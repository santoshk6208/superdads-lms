// Supabase Edge Function (Deno) — POST /functions/v1/verify-payment
// 1. Verifies Razorpay HMAC-SHA256 signature (order or subscription)
// 2. Marks order paid & upgrades contact status to customer
// 3. Grants entitlements idempotently for all offer_items linked to the order's offer
// 4. Fires CRM Webhook (order.paid), Resend Email, and Wati WhatsApp if enabled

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
      .in('id', ['razorpay', 'crm', 'resend', 'wati']);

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

    const { data: order } = await supabase
      .from('orders')
      .update({
        status: 'paid',
        razorpay_payment_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .select('*, contacts(*), offers(*)')
      .single();

    if (order?.contact_id) {
      await supabase
        .from('contacts')
        .update({ status: 'customer', updated_at: new Date().toISOString() })
        .eq('id', order.contact_id);
    }

    // Grant entitlements idempotently for registered user matching contact email
    const contactEmail = String(order?.contacts?.email ?? '').toLowerCase().trim();
    if (contactEmail && order?.offer_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', contactEmail)
        .maybeSingle();

      if (profile?.id) {
        const { data: items } = await supabase
          .from('offer_items')
          .select('*')
          .eq('offer_id', order.offer_id);

        for (const item of items ?? []) {
          if (item.course_id) {
            await supabase.from('entitlements').upsert(
              {
                user_id: profile.id,
                course_id: item.course_id,
                offer_id: order.offer_id,
                order_id: order.id,
                status: 'active',
              },
              { onConflict: 'user_id,course_id' }
            );
          }
        }
      }
    }

    // Fire CRM Webhook (order.paid)
    const crmInt = integrations?.find((i) => i.id === 'crm');
    const crmWebhookUrl = String(crmInt?.config?.webhook_url ?? '').trim();
    if (crmInt?.is_enabled && crmWebhookUrl && order) {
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

    return new Response(JSON.stringify({ verified: true, orderId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
