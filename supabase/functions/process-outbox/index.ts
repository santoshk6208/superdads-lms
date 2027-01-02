// Supabase Edge Function (Deno) — POST /functions/v1/process-outbox
// Processes pending outbox_events (order.paid, order.refunded, etc.) with suppression checks,
// template snapshot rendering, exponential backoff retries, and scheduled post publishing.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function renderSnapshot(text: string, vars: Record<string, unknown>): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const nowIso = new Date().toISOString();

    // Also run idempotent scheduled post publisher
    const { data: publishedPosts } = await supabase.rpc('publish_due_scheduled_posts');

    // Fetch due outbox events
    const { data: events, error: fetchErr } = await supabase
      .from('outbox_events')
      .select('*')
      .eq('status', 'pending')
      .or(`next_retry_at.is.null,next_retry_at.lte.${nowIso}`)
      .order('created_at', { ascending: true })
      .limit(25);

    if (fetchErr) {
      return new Response(JSON.stringify({ error: fetchErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: templates } = await supabase
      .from('message_templates')
      .select('*')
      .eq('is_active', true);

    const { data: settings } = await supabase
      .from('integration_settings')
      .select('*')
      .in('id', ['resend', 'wati', 'crm']);

    const byId = Object.fromEntries((settings ?? []).map((s) => [s.id, s]));

    let processed = 0;
    let failed = 0;
    let retried = 0;

    for (const ev of events ?? []) {
      const payload = (ev.payload ?? {}) as Record<string, unknown>;
      const triggerEvent =
        ev.event_type === 'order.paid'
          ? 'order_paid'
          : ev.event_type === 'order.refunded'
            ? 'order_refunded'
            : 'manual';

      const matchingTemplates = (templates ?? []).filter(
        (t) => t.trigger_event === triggerEvent
      );

      let eventError: string | null = null;

      try {
        for (const tpl of matchingTemplates) {
          const recipient =
            tpl.channel === 'email_resend'
              ? String(payload.email ?? '')
              : String(payload.phone ?? '');
          if (!recipient) continue;

          const supChannel = tpl.channel === 'email_resend' ? 'email' : 'whatsapp';
          const cleanId =
            supChannel === 'email'
              ? recipient.toLowerCase().trim()
              : recipient.replace(/[^0-9]/g, '');

          const { data: suppressed } = await supabase.rpc('is_suppressed', {
            p_channel: supChannel,
            p_identifier: cleanId,
          });

          if (suppressed) {
            await supabase.from('communication_logs').insert({
              channel: tpl.channel,
              recipient,
              subject_or_template: tpl.subject_or_template,
              offer_id: (payload.offer_id as string) ?? null,
              status: 'failed',
              provider_response: { suppressed: true, outbox_event_id: ev.id },
            });
            continue;
          }

          const renderedSubject = renderSnapshot(tpl.subject_or_template, payload);
          const renderedBody = renderSnapshot(tpl.body, payload);

          let dispatchStatus: 'sent' | 'queued' | 'failed' = 'queued';
          let providerResponse: Record<string, unknown> = { outbox_event_id: ev.id };

          if (tpl.channel === 'email_resend') {
            const apiKey = Deno.env.get('RESEND_API_KEY');
            const cfg = byId['resend']?.config ?? {};
            if (apiKey) {
              const res = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  from: `${cfg.from_name || 'SuperDads Alliance'} <${cfg.from_email || 'onboarding@resend.dev'}>`,
                  to: [recipient],
                  subject: renderedSubject,
                  html: `<p>${renderedBody}</p>`,
                }),
              });
              providerResponse = await res.json().catch(() => ({ status: res.status }));
              dispatchStatus = res.ok ? 'sent' : 'failed';
              if (!res.ok) eventError = `Resend HTTP ${res.status}`;
            } else {
              providerResponse = { note: 'RESEND_API_KEY not set; logged as queued', outbox_event_id: ev.id };
            }
          } else if (tpl.channel === 'whatsapp_wati') {
            const watiToken = Deno.env.get('WATI_API_TOKEN');
            const cfg = byId['wati']?.config ?? {};
            if (watiToken && cfg.endpoint) {
              const res = await fetch(
                `${String(cfg.endpoint).replace(/\/$/, '')}/api/v1/sendTemplateMessage?whatsappNumber=${cleanId}`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${watiToken}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    template_name: renderedSubject,
                    broadcast_name: 'sda_outbox',
                    parameters: [{ name: 'message', value: renderedBody }],
                  }),
                }
              );
              providerResponse = await res.json().catch(() => ({ status: res.status }));
              dispatchStatus = res.ok ? 'sent' : 'failed';
              if (!res.ok) eventError = `Wati HTTP ${res.status}`;
            } else {
              providerResponse = { note: 'WATI_API_TOKEN/endpoint not set; logged as queued', outbox_event_id: ev.id };
            }
          }

          await supabase.from('communication_logs').insert({
            channel: tpl.channel,
            recipient,
            subject_or_template: renderedSubject,
            offer_id: (payload.offer_id as string) ?? null,
            status: dispatchStatus,
            provider_response: providerResponse,
          });
        }
      } catch (err) {
        eventError = (err as Error).message;
      }

      if (eventError) {
        const nextAttempts = Number(ev.attempts ?? 0) + 1;
        const maxAttempts = Number(ev.max_attempts ?? 5);
        if (nextAttempts >= maxAttempts) {
          failed += 1;
          await supabase
            .from('outbox_events')
            .update({ status: 'failed', attempts: nextAttempts, last_error: eventError })
            .eq('id', ev.id);
        } else {
          retried += 1;
          const nextRetryAt = new Date(Date.now() + Math.pow(2, nextAttempts) * 60_000).toISOString();
          await supabase
            .from('outbox_events')
            .update({
              status: 'pending',
              attempts: nextAttempts,
              last_error: eventError,
              next_retry_at: nextRetryAt,
            })
            .eq('id', ev.id);
        }
      } else {
        processed += 1;
        await supabase
          .from('outbox_events')
          .update({
            status: 'processed',
            attempts: Number(ev.attempts ?? 0) + 1,
            processed_at: new Date().toISOString(),
            last_error: null,
          })
          .eq('id', ev.id);
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        processed,
        retried,
        failed,
        publishedScheduledPosts: Number(publishedPosts ?? 0),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
