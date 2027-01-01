// Supabase Edge Function (Deno) — POST /functions/v1/create-order
// 1. Upserts Contact (Lead) from Step 1 of Checkout (Name, Email, Phone)
// 2. Fires CRM Webhook (lead.captured) if enabled in integration_settings
// 3. Validates Offer, Payment Plan, and Coupon expiry/cap
// 4. Creates Razorpay Order/Subscription (using env secrets or integration_settings) or demo mode if keys unset
// 5. Persists Order snapshot in public.orders

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { checkoutSlug, offerId, paymentPlanId, couponCode, referredByCode, contact } =
      await req.json();

    const cleanEmail = String(contact?.email ?? '').toLowerCase().trim();
    const cleanName = String(contact?.fullName ?? '').trim();
    const cleanPhone = String(contact?.phone ?? '').trim();

    if (!cleanEmail || !cleanName) {
      return new Response(JSON.stringify({ error: 'Name and email are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Upsert Lead into public.contacts
    const { data: contactRow, error: contactErr } = await supabase
      .from('contacts')
      .upsert(
        {
          full_name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          source_checkout_slug: checkoutSlug,
          referred_by_code: referredByCode || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      )
      .select()
      .single();

    if (contactErr) throw contactErr;

    // 2. Load Payment Plan & Offer
    const { data: plan, error: planErr } = await supabase
      .from('offer_payment_plans')
      .select('*, offers(*)')
      .eq('id', paymentPlanId)
      .eq('offer_id', offerId)
      .single();

    if (planErr || !plan) {
      return new Response(JSON.stringify({ error: 'Invalid offer or payment plan' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Fire CRM Webhook for lead.captured (non-blocking)
    const { data: integrations } = await supabase
      .from('integration_settings')
      .select('*')
      .in('id', ['razorpay', 'crm']);

    const crmInt = integrations?.find((i) => i.id === 'crm');
    const crmWebhookUrl = String(crmInt?.config?.webhook_url ?? '').trim();
    if (crmInt?.is_enabled && crmWebhookUrl) {
      try {
        const crmRes = await fetch(crmWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'lead.captured',
            source: 'superdads-lms',
            checkoutSlug,
            offerId,
            contact: { id: contactRow.id, fullName: cleanName, email: cleanEmail, phone: cleanPhone },
            timestamp: new Date().toISOString(),
          }),
        });
        await supabase.from('communication_logs').insert({
          channel: 'crm_webhook',
          recipient: cleanEmail,
          subject_or_template: 'lead.captured',
          offer_id: offerId,
          status: crmRes.ok ? 'sent' : 'failed',
        });
      } catch {
        await supabase.from('communication_logs').insert({
          channel: 'crm_webhook',
          recipient: cleanEmail,
          subject_or_template: 'lead.captured',
          offer_id: offerId,
          status: 'failed',
        });
      }
    }

    // 4. Server-side Coupon Validation
    let discountPaise = 0;
    if (couponCode) {
      const { data: coupon } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', String(couponCode).toUpperCase().trim())
        .eq('is_active', true)
        .maybeSingle();

      const notExpired = !coupon?.expires_at || new Date(coupon.expires_at) > new Date();
      const underCap = !coupon?.max_uses || coupon.used_count < coupon.max_uses;
      const matchesOffer = !coupon?.offer_id || coupon.offer_id === offerId;

      if (coupon && notExpired && underCap && matchesOffer) {
        discountPaise =
          coupon.discount_type === 'percent'
            ? Math.round((plan.amount_paise * coupon.discount_value) / 100)
            : Math.min(plan.amount_paise, coupon.discount_value);
      }
    }

    const finalAmountPaise = Math.max(0, plan.amount_paise - discountPaise);
    const receiptId = `SDA-${Date.now()}`;

    // 5. Create Razorpay Order / Subscription if keys configured
    const rzpInt = integrations?.find((i) => i.id === 'razorpay');
    const rzpKey =
      Deno.env.get('RAZORPAY_KEY_ID') || String(rzpInt?.config?.key_id ?? '').trim();
    const rzpSecret =
      Deno.env.get('RAZORPAY_KEY_SECRET') || String(rzpInt?.config?.key_secret ?? '').trim();

    let razorpayOrderId: string | null = null;
    let razorpaySubscriptionId: string | null = null;
    let mode: 'razorpay' | 'demo' = 'demo';

    if (finalAmountPaise > 0 && rzpKey && rzpSecret) {
      const authHeader = `Basic ${btoa(`${rzpKey}:${rzpSecret}`)}`;
      if (plan.plan_type === 'emi_subscription' && plan.razorpay_plan_id) {
        const subRes = await fetch('https://api.razorpay.com/v1/subscriptions', {
          method: 'POST',
          headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan_id: plan.razorpay_plan_id,
            total_count: plan.installment_count,
            customer_notify: 1,
          }),
        });
        const subData = await subRes.json();
        if (!subRes.ok || !subData?.id) {
          throw new Error(subData?.error?.description || 'Failed to create Razorpay subscription');
        }
        razorpaySubscriptionId = subData.id;
        mode = 'razorpay';
      } else {
        const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: finalAmountPaise,
            currency: 'INR',
            receipt: receiptId,
          }),
        });
        const orderData = await orderRes.json();
        if (!orderRes.ok || !orderData?.id) {
          throw new Error(orderData?.error?.description || 'Failed to create Razorpay order');
        }
        razorpayOrderId = orderData.id;
        mode = 'razorpay';
      }
    }

    // 6. Persist Order Snapshot
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        contact_id: contactRow.id,
        offer_id: offerId,
        payment_plan_id: paymentPlanId,
        coupon_code: couponCode || null,
        referred_by_code: referredByCode || null,
        base_amount_paise: plan.amount_paise,
        discount_paise: discountPaise,
        final_amount_paise: finalAmountPaise,
        status: finalAmountPaise === 0 ? 'paid' : 'pending',
        razorpay_order_id: razorpayOrderId ?? `order_demo_${Date.now()}`,
        razorpay_subscription_id: razorpaySubscriptionId,
        receipt_id: receiptId,
      })
      .select()
      .single();

    if (orderErr) throw orderErr;

    return new Response(
      JSON.stringify({
        orderId: order.id,
        receiptId,
        keyId: mode === 'razorpay' ? rzpKey : null,
        razorpayOrderId: order.razorpay_order_id,
        razorpaySubscriptionId: order.razorpay_subscription_id,
        amountPaise: finalAmountPaise,
        isFree: finalAmountPaise === 0,
        mode,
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
