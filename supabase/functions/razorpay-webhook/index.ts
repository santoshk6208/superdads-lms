// Supabase Edge Function (Deno) — POST /functions/v1/razorpay-webhook
// Handles order.paid, payment.captured, and refund.processed idempotently via webhook_events.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (expected !== signature) {
    return new Response('Invalid webhook signature', { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const eventId = req.headers.get('x-razorpay-event-id') ?? `${event.event}_${event.created_at}`;

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // Idempotency check
  const { data: existing } = await supabase
    .from('webhook_events')
    .select('id')
    .eq('event_id', eventId)
    .maybeSingle();

  if (existing) {
    return new Response(JSON.stringify({ ok: true, duplicate: true }), { status: 200 });
  }

  await supabase.from('webhook_events').insert({
    event_id: eventId,
    event_type: event.event,
    payload: event,
    processed_status: 'success',
  });

  if (event.event === 'refund.processed') {
    const paymentId = event.payload?.refund?.entity?.payment_id;
    if (paymentId) {
      const { data: order } = await supabase
        .from('orders')
        .update({ status: 'refunded', updated_at: new Date().toISOString() })
        .eq('razorpay_payment_id', paymentId)
        .select('id')
        .maybeSingle();

      if (order) {
        await supabase
          .from('entitlements')
          .update({ status: 'revoked', revoked_at: new Date().toISOString() })
          .eq('order_id', order.id);
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 });
});
