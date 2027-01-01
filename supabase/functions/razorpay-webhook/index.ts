// Supabase Edge Function (Deno) — POST /functions/v1/razorpay-webhook
// Handles payment.captured, order.paid, subscription.charged, and refund.processed
// idempotently via webhook_events + transactional RPCs (fulfill_paid_order / refund_paid_order).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return expected === signature;
}

Deno.serve(async (req) => {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const { data: rzpInt } = await supabase
    .from('integration_settings')
    .select('config')
    .eq('id', 'razorpay')
    .maybeSingle();

  const webhookSecret =
    Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ||
    Deno.env.get('RAZORPAY_KEY_SECRET') ||
    String(rzpInt?.config?.webhook_secret ?? rzpInt?.config?.key_secret ?? '').trim();

  if (!webhookSecret) {
    return new Response('Webhook secret not configured', { status: 400 });
  }

  const valid = await verifyWebhookSignature(rawBody, signature, webhookSecret);
  if (!valid) {
    return new Response('Invalid webhook signature', { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const eventId = req.headers.get('x-razorpay-event-id') ?? `${event.event}_${event.created_at}`;

  // Inbox idempotency check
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

  if (
    event.event === 'payment.captured' ||
    event.event === 'order.paid' ||
    event.event === 'subscription.charged'
  ) {
    const paymentEntity = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;
    const subEntity = event.payload?.subscription?.entity;

    const rzpOrderId = paymentEntity?.order_id ?? orderEntity?.id;
    const rzpSubId = subEntity?.id ?? paymentEntity?.subscription_id;
    const rzpPaymentId = paymentEntity?.id ?? null;

    let orderRowId: string | null = null;
    if (rzpOrderId) {
      const { data } = await supabase
        .from('orders')
        .select('id')
        .eq('razorpay_order_id', rzpOrderId)
        .maybeSingle();
      orderRowId = data?.id ?? null;
    } else if (rzpSubId) {
      const { data } = await supabase
        .from('orders')
        .select('id')
        .eq('razorpay_subscription_id', rzpSubId)
        .maybeSingle();
      orderRowId = data?.id ?? null;
    }

    if (orderRowId) {
      await supabase.rpc('fulfill_paid_order', {
        p_order_id: orderRowId,
        p_razorpay_payment_id: rzpPaymentId,
      });
    }
  } else if (event.event === 'refund.processed') {
    const paymentId = event.payload?.refund?.entity?.payment_id;
    if (paymentId) {
      const { data: order } = await supabase
        .from('orders')
        .select('id')
        .eq('razorpay_payment_id', paymentId)
        .maybeSingle();

      if (order?.id) {
        await supabase.rpc('refund_paid_order', {
          p_order_id: order.id,
          p_reason: 'razorpay_refund_processed',
        });
      }
    }
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 });
});
