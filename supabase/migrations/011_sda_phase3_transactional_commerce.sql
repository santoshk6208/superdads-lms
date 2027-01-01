-- Phase 3: Transactional Commerce, Outbox Events, Atomic Coupon Redemption & Source-Scoped Refunds

-- 1. Transactional Outbox Events
CREATE TABLE IF NOT EXISTS public.outbox_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  event_type TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

ALTER TABLE public.outbox_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "outbox_events_admin_select" ON public.outbox_events;
CREATE POLICY "outbox_events_admin_select"
  ON public.outbox_events FOR SELECT
  USING (public.is_admin());

-- 2. Atomic Coupon Redemption (prevents race condition when contending for last use)
CREATE OR REPLACE FUNCTION public.redeem_coupon_atomic(p_coupon_code TEXT, p_offer_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  IF p_coupon_code IS NULL OR btrim(p_coupon_code) = '' THEN
    RETURN false;
  END IF;

  UPDATE public.coupons
  SET used_count = used_count + 1
  WHERE code = upper(btrim(p_coupon_code))
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW())
    AND (max_uses IS NULL OR used_count < max_uses)
    AND (offer_id IS NULL OR offer_id = p_offer_id);

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Transactional & Idempotent Order Fulfillment
CREATE OR REPLACE FUNCTION public.fulfill_paid_order(
  p_order_id UUID,
  p_razorpay_payment_id TEXT DEFAULT NULL
)
RETURNS TABLE (
  fulfilled BOOLEAN,
  already_paid BOOLEAN,
  granted_courses INTEGER
) AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_contact_email TEXT;
  v_user_id UUID;
  v_item RECORD;
  v_granted INTEGER := 0;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, 0;
    RETURN;
  END IF;

  -- Do not regress refunded or already-paid orders
  IF v_order.status = 'paid' THEN
    RETURN QUERY SELECT true, true, 0;
    RETURN;
  END IF;
  IF v_order.status = 'refunded' THEN
    RETURN QUERY SELECT false, false, 0;
    RETURN;
  END IF;

  UPDATE public.orders
  SET
    status = 'paid',
    razorpay_payment_id = COALESCE(p_razorpay_payment_id, public.orders.razorpay_payment_id),
    updated_at = NOW()
  WHERE id = p_order_id;

  IF v_order.contact_id IS NOT NULL THEN
    UPDATE public.contacts
    SET status = 'customer', updated_at = NOW()
    WHERE id = v_order.contact_id;

    SELECT lower(btrim(email)) INTO v_contact_email
    FROM public.contacts
    WHERE id = v_order.contact_id;
  END IF;

  IF v_order.coupon_code IS NOT NULL THEN
    PERFORM public.redeem_coupon_atomic(v_order.coupon_code, v_order.offer_id);
  END IF;

  v_user_id := v_order.user_id;
  IF v_user_id IS NULL AND v_contact_email IS NOT NULL THEN
    SELECT id INTO v_user_id
    FROM public.profiles
    WHERE lower(btrim(email)) = v_contact_email
    LIMIT 1;
  END IF;

  IF v_user_id IS NOT NULL AND v_order.offer_id IS NOT NULL THEN
    FOR v_item IN
      SELECT course_id FROM public.offer_items
      WHERE offer_id = v_order.offer_id AND course_id IS NOT NULL
    LOOP
      PERFORM public.grant_course_entitlement(
        v_user_id,
        v_item.course_id,
        v_order.offer_id,
        v_order.id,
        'order',
        v_order.id::text,
        NOW(),
        NULL
      );
      v_granted := v_granted + 1;
    END LOOP;
  END IF;

  INSERT INTO public.outbox_events (event_type, aggregate_type, aggregate_id, payload)
  VALUES (
    'order.paid',
    'order',
    v_order.id::text,
    jsonb_build_object(
      'order_id', v_order.id,
      'offer_id', v_order.offer_id,
      'final_amount_paise', v_order.final_amount_paise,
      'contact_email', v_contact_email,
      'granted_courses', v_granted
    )
  );

  RETURN QUERY SELECT true, false, v_granted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Source-Scoped Refund (revokes ONLY grants from this order_id; preserves other valid grants)
CREATE OR REPLACE FUNCTION public.refund_paid_order(
  p_order_id UUID,
  p_reason TEXT DEFAULT 'razorpay_refund'
)
RETURNS INTEGER AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_ent RECORD;
  v_revoked INTEGER := 0;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR v_order.status = 'refunded' THEN
    RETURN 0;
  END IF;

  UPDATE public.orders
  SET status = 'refunded', updated_at = NOW()
  WHERE id = p_order_id;

  FOR v_ent IN
    SELECT user_id, course_id
    FROM public.entitlements
    WHERE source_type = 'order'
      AND source_id = p_order_id::text
      AND status = 'active'
  LOOP
    v_revoked := v_revoked + public.revoke_entitlement_source(
      v_ent.user_id,
      v_ent.course_id,
      'order',
      p_order_id::text,
      p_reason
    );
  END LOOP;

  INSERT INTO public.outbox_events (event_type, aggregate_type, aggregate_id, payload)
  VALUES (
    'order.refunded',
    'order',
    p_order_id::text,
    jsonb_build_object('order_id', p_order_id, 'revoked_grants', v_revoked, 'reason', p_reason)
  );

  RETURN v_revoked;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
