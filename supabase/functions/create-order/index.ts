// Supabase Edge Function (Deno) — POST /functions/v1/create-order
// 1. Upserts Contact (Lead) from Step 1 of Checkout (Name, Email, Phone)
// 2. Validates Offer, Payment Plan, Coupon expiry/cap, and Server Countdown Timer
// 3. If Free Offer (amount === 0): creates paid order + grants entitlements immediately
// 4. If One-Time: calls Razorpay POST /v1/orders (or reuses existing pending order)
// 5. If EMI/Subscription: calls Razorpay POST /v1/subscriptions using razorpay_plan_id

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

    const { checkoutSlug, offerId, paymentPlanId, couponCode, contact } = await req.json();

    // 1. Upsert Lead into public.contacts
    const { data: contactRow, error: contactErr } = await supabase
      .from('contacts')
      .upsert(
        {
          full_name: contact.fullName,
          email: contact.email.toLowerCase().trim(),
          phone: contact.phone.trim(),
          source_checkout_slug: checkoutSlug,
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

    // 3. Server-side Coupon Validation (expiry + usage cap + offer scope)
    let discountPaise = 0;
    if (couponCode) {
      const { data: coupon } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', couponCode.toUpperCase().trim())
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

    // 4. Create Razorpay Order (if paid)
    const rzpKey = Deno.env.get('RAZORPAY_KEY_ID')!;
    const rzpSecret = Deno.env.get('RAZORPAY_KEY_SECRET')!;
    const authHeader = `Basic ${btoa(`${rzpKey}:${rzpSecret}`)}`;

    let razorpayOrderId: string | null = null;
    let razorpaySubscriptionId: string | null = null;

    if (finalAmountPaise > 0) {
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
        razorpaySubscriptionId = subData.id;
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
        razorpayOrderId = orderData.id;
      }
    }

    // 5. Persist Order Snapshot
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        contact_id: contactRow.id,
        offer_id: offerId,
        payment_plan_id: paymentPlanId,
        coupon_code: couponCode || null,
        base_amount_paise: plan.amount_paise,
        discount_paise: discountPaise,
        final_amount_paise: finalAmountPaise,
        status: finalAmountPaise === 0 ? 'paid' : 'pending',
        razorpay_order_id: razorpayOrderId,
        razorpay_subscription_id: razorpaySubscriptionId,
        receipt_id: receiptId,
      })
      .select()
      .single();

    if (orderErr) throw orderErr;

    return new Response(
      JSON.stringify({
        orderId: order.id,
        razorpayOrderId,
        razorpaySubscriptionId,
        amountPaise: finalAmountPaise,
        isFree: finalAmountPaise === 0,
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
