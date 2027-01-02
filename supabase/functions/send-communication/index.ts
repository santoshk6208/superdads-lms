// Supabase Edge Function (Deno) — POST /functions/v1/send-communication
// Dispatches real Resend emails, Wati WhatsApp templates, or External CRM Webhooks & logs to communication_logs.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { channel, recipient, subjectOrTemplate, body, offerId, payload } = await req.json();

    // Enforce channel suppression at dispatch time (CE-03)
    if (channel === 'email_resend' || channel === 'whatsapp_wati') {
      const supChannel = channel === 'email_resend' ? 'email' : 'whatsapp';
      const cleanId =
        supChannel === 'email'
          ? String(recipient ?? '').toLowerCase().trim()
          : String(recipient ?? '').replace(/[^0-9]/g, '');

      const { data: suppressed } = await supabase.rpc('is_suppressed', {
        p_channel: supChannel,
        p_identifier: cleanId,
      });

      if (suppressed) {
        await supabase.from('communication_logs').insert({
          channel,
          recipient,
          subject_or_template: subjectOrTemplate,
          offer_id: offerId ?? null,
          status: 'failed',
          provider_response: { suppressed: true, reason: 'Recipient unsubscribed / suppressed' },
        });
        return new Response(
          JSON.stringify({
            ok: false,
            suppressed: true,
            status: 'failed',
            error: 'Recipient is suppressed / unsubscribed for this channel.',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const { data: settings } = await supabase
      .from('integration_settings')
      .select('*')
      .in('id', ['resend', 'wati', 'crm']);

    const byId = Object.fromEntries((settings ?? []).map((s) => [s.id, s]));
    let status: 'sent' | 'failed' | 'queued' = 'queued';
    let providerResponse: Record<string, unknown> = {};

    if (channel === 'email_resend') {
      const apiKey = Deno.env.get('RESEND_API_KEY');
      const cfg = byId['resend']?.config ?? {};
      if (apiKey) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: `${cfg.from_name || 'SuperDads Alliance'} <${cfg.from_email || 'onboarding@resend.dev'}>`,
            to: [recipient],
            subject: subjectOrTemplate,
            html: `<p>${body || ''}</p>`,
          }),
        });
        providerResponse = await res.json();
        status = res.ok ? 'sent' : 'failed';
      } else {
        providerResponse = { note: 'RESEND_API_KEY not set in Supabase Secrets; logged as queued.' };
      }
    } else if (channel === 'whatsapp_wati') {
      const watiToken = Deno.env.get('WATI_API_TOKEN');
      const cfg = byId['wati']?.config ?? {};
      if (watiToken && cfg.endpoint) {
        const cleanPhone = String(recipient).replace(/[^0-9]/g, '');
        const res = await fetch(
          `${String(cfg.endpoint).replace(/\/$/, '')}/api/v1/sendTemplateMessage?whatsappNumber=${cleanPhone}`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${watiToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              template_name: subjectOrTemplate || cfg.default_template || 'sda_welcome_access',
              broadcast_name: 'sda_lms',
              parameters: [{ name: 'message', value: body || '' }],
            }),
          }
        );
        providerResponse = await res.json().catch(() => ({ status: res.status }));
        status = res.ok ? 'sent' : 'failed';
      } else {
        providerResponse = { note: 'WATI_API_TOKEN or endpoint not configured; logged as queued.' };
      }
    } else if (channel === 'crm_webhook') {
      const cfg = byId['crm']?.config ?? {};
      if (cfg.webhook_url) {
        const res = await fetch(cfg.webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload ?? { recipient, offerId, event: subjectOrTemplate }),
        });
        status = res.ok ? 'sent' : 'failed';
        providerResponse = { httpStatus: res.status };
      } else {
        providerResponse = { note: 'CRM webhook_url not configured; logged as queued.' };
      }
    }

    await supabase.from('communication_logs').insert({
      channel,
      recipient,
      subject_or_template: subjectOrTemplate,
      offer_id: offerId || null,
      status,
      provider_response: providerResponse,
    });

    return new Response(JSON.stringify({ status, providerResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
