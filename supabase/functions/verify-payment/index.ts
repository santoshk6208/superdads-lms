// Supabase Edge Function (Deno) — POST /functions/v1/verify-payment
// 1. Verifies Razorpay HMAC-SHA256 signature (order or subscription)
// 2. Calls transactional, idempotent fulfill_paid_order RPC (order + contact + coupon + grants + outbox)
// 3. Fires CRM Webhook (order.paid) if enabled and not already fulfilled

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function verifyHmacSha256(
  payload: string,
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
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const expected = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return expected === signature;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_subscription_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await req.json();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: integrations } = await supabase
      .from('integration_settings')
      .select('*')
      .in('id', ['razorpay', 'crm']);

    const rzpInt = integrations?.find((i) => i.id === 'razorpay');
    const secret =
      Deno.env.get('RAZORPAY_KEY_SECRET') || String(rzpInt?.config?.key_secret ?? '').trim();

    if (!secret) {
      return new Response(JSON.stringify({ error: 'Razorpay secret not configured' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const sigPayload = razorpay_subscription_id
      ? `${razorpay_payment_id}|${razorpay_subscription_id}`
      : `${razorpay_order_id}|${razorpay_payment_id}`;

    const valid = await verifyHmacSha256(sigPayload, razorpay_signature, secret);

    if (!valid) {
      return new Response(JSON.stringify({ error: 'Invalid payment signature' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: fulfillRows, error: fulfillErr } = await supabase.rpc('fulfill_paid_order', {
      p_order_id: orderId,
      p_razorpay_payment_id: razorpay_payment_id,
    });

    if (fulfillErr) throw fulfillErr;
    const result = Array.isArray(fulfillRows) ? fulfillRows[0] : fulfillRows;

    // Fire CRM Webhook only on first fulfillment (idempotent)
    if (result?.fulfilled && !result?.already_paid) {
      const crmInt = integrations?.find((i) => i.id === 'crm');
      const crmWebhookUrl = String(crmInt?.config?.webhook_url ?? '').trim();
      if (crmInt?.is_enabled && crmWebhookUrl) {
        const { data: order } = await supabase
          .from('orders')
          .select('*, contacts(*), offers(*)')
          .eq('id', orderId)
          .maybeSingle();

        const contactEmail = String(order?.contacts?.email ?? '').toLowerCase().trim();
        if (order) {
          try {
            const crmRes = await fetch(crmWebhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: 'order.paid',
                source: 'superdads-lms',
                orderId: order.id,
                receiptId: order.receipt_id,
                amountInr: Math.round((order.final_amount_paise ?? 0) / 100),
                offerId: order.offer_id,
                offerName: order.offers?.name,
                razorpayPaymentId: razorpay_payment_id,
                contact: {
                  fullName: order.contacts?.full_name,
                  email: contactEmail,
                  phone: order.contacts?.phone,
                },
                timestamp: new Date().toISOString(),
              }),
            });
            await supabase.from('communication_logs').insert({
              channel: 'crm_webhook',
              recipient: contactEmail || orderId,
              subject_or_template: 'order.paid',
              offer_id: order.offer_id,
              status: crmRes.ok ? 'sent' : 'failed',
            });
          } catch {
            await supabase.from('communication_logs').insert({
              channel: 'crm_webhook',
              recipient: contactEmail || orderId,
              subject_or_template: 'order.paid',
              offer_id: order.offer_id,
              status: 'failed',
            });
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        verified: true,
        orderId,
        alreadyPaid: Boolean(result?.already_paid),
        grantedCourses: result?.granted_courses ?? 0,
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
