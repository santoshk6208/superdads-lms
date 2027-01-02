-- Module 2: Referral Earnings & Payout Integrity
-- Note: Pending user approval before applying to production Supabase.

-- 1. Traceability & Idempotency columns on commission_ledger
ALTER TABLE public.commission_ledger
  ADD COLUMN IF NOT EXISTS source_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS commission_rate_pct NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS rule_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS buyer_name_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS receipt_id_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS reversed_at TIMESTAMPTZ;

-- Prevent duplicate commissions for the same (affiliate, order, tier) on duplicate webhooks
CREATE UNIQUE INDEX IF NOT EXISTS uq_commission_affiliate_order_tier
  ON public.commission_ledger (affiliate_user_id, order_id, tier);

-- 2. Lock down payout_requests RLS so members CANNOT forge status='processed' or arbitrary amounts
DROP POLICY IF EXISTS "payouts_own_all" ON public.payout_requests;
DROP POLICY IF EXISTS "payouts_own_read" ON public.payout_requests;
CREATE POLICY "payouts_own_read" ON public.payout_requests
  FOR SELECT USING (affiliate_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "payouts_admin_all" ON public.payout_requests;
CREATE POLICY "payouts_admin_all" ON public.payout_requests
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. Server-side transactional payout request RPC (prevents over-withdrawal & duplicate requests)
CREATE OR REPLACE FUNCTION public.request_affiliate_payout(p_amount_paise INTEGER)
RETURNS public.payout_requests AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_affiliate public.affiliate_profiles;
  v_approved_paise INTEGER := 0;
  v_committed_paise INTEGER := 0;
  v_available_paise INTEGER := 0;
  v_has_pending BOOLEAN := false;
  v_row public.payout_requests;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount_paise IS NULL OR p_amount_paise <= 0 THEN
    RAISE EXCEPTION 'Payout amount must be greater than zero';
  END IF;

  SELECT * INTO v_affiliate
  FROM public.affiliate_profiles
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No affiliate profile found for current user';
  END IF;

  IF v_affiliate.upi_or_bank IS NULL OR btrim(v_affiliate.upi_or_bank) = '' THEN
    RAISE EXCEPTION 'Payout destination (UPI/Bank) is not configured';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.payout_requests
    WHERE affiliate_user_id = v_uid AND status = 'requested'
  ) INTO v_has_pending;

  IF v_has_pending THEN
    RAISE EXCEPTION 'A payout request is already pending';
  END IF;

  SELECT COALESCE(SUM(amount_paise), 0) INTO v_approved_paise
  FROM public.commission_ledger
  WHERE affiliate_user_id = v_uid AND status = 'approved';

  SELECT COALESCE(SUM(amount_paise), 0) INTO v_committed_paise
  FROM public.payout_requests
  WHERE affiliate_user_id = v_uid AND status IN ('requested', 'processed');

  v_available_paise := GREATEST(0, v_approved_paise - v_committed_paise);

  IF p_amount_paise > v_available_paise THEN
    RAISE EXCEPTION 'Requested amount exceeds verified available balance';
  END IF;

  INSERT INTO public.payout_requests (affiliate_user_id, amount_paise, status)
  VALUES (v_uid, p_amount_paise, 'requested')
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Trigger on public.orders to idempotently record Tier 1 / Tier 2 commissions on paid orders
--    and claw back commissions on refunded/canceled orders (preserving fulfill_paid_order/refund_paid_order).
CREATE OR REPLACE FUNCTION public.sync_order_commissions_trigger()
RETURNS TRIGGER AS $$
DECLARE
  v_ref_code TEXT;
  v_buyer_name TEXT;
  v_t1_aff public.affiliate_profiles;
  v_t2_aff public.affiliate_profiles;
  v_t1_paise INTEGER;
  v_t2_paise INTEGER;
BEGIN
  IF NEW.status = 'paid' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
    IF NEW.contact_id IS NOT NULL AND NEW.final_amount_paise > 0 THEN
      SELECT referred_by_code, full_name INTO v_ref_code, v_buyer_name
      FROM public.contacts WHERE id = NEW.contact_id;

      IF v_ref_code IS NOT NULL AND btrim(v_ref_code) <> '' THEN
        SELECT * INTO v_t1_aff
        FROM public.affiliate_profiles
        WHERE UPPER(referral_code) = UPPER(btrim(v_ref_code))
        LIMIT 1;

        IF FOUND AND (NEW.user_id IS NULL OR v_t1_aff.user_id <> NEW.user_id) THEN
          v_t1_paise := ROUND(NEW.final_amount_paise * (v_t1_aff.tier1_rate_pct / 100.0));
          IF v_t1_paise > 0 THEN
            INSERT INTO public.commission_ledger (
              affiliate_user_id, order_id, tier, amount_paise, status,
              source_payment_id, commission_rate_pct, rule_snapshot, buyer_name_snapshot, receipt_id_snapshot
            )
            VALUES (
              v_t1_aff.user_id, NEW.id, 1, v_t1_paise, 'approved',
              NEW.razorpay_payment_id, v_t1_aff.tier1_rate_pct,
              jsonb_build_object('tier', 1, 'rate_pct', v_t1_aff.tier1_rate_pct, 'referral_code', v_t1_aff.referral_code),
              COALESCE(v_buyer_name, 'Customer'), NEW.receipt_id
            )
            ON CONFLICT (affiliate_user_id, order_id, tier) DO NOTHING;
          END IF;

          IF v_t1_aff.parent_affiliate_id IS NOT NULL THEN
            SELECT * INTO v_t2_aff
            FROM public.affiliate_profiles
            WHERE user_id = v_t1_aff.parent_affiliate_id
            LIMIT 1;
            IF FOUND AND (NEW.user_id IS NULL OR v_t2_aff.user_id <> NEW.user_id) THEN
              v_t2_paise := ROUND(NEW.final_amount_paise * (v_t2_aff.tier2_rate_pct / 100.0));
              IF v_t2_paise > 0 THEN
                INSERT INTO public.commission_ledger (
                  affiliate_user_id, order_id, tier, amount_paise, status,
                  source_payment_id, commission_rate_pct, rule_snapshot, buyer_name_snapshot, receipt_id_snapshot
                )
                VALUES (
                  v_t2_aff.user_id, NEW.id, 2, v_t2_paise, 'approved',
                  NEW.razorpay_payment_id, v_t2_aff.tier2_rate_pct,
                  jsonb_build_object('tier', 2, 'rate_pct', v_t2_aff.tier2_rate_pct, 'referral_code', v_t2_aff.referral_code),
                  COALESCE(v_buyer_name, 'Customer'), NEW.receipt_id
                )
                ON CONFLICT (affiliate_user_id, order_id, tier) DO NOTHING;
              END IF;
            END IF;
          END IF;
        END IF;
      END IF;
    END IF;
  ELSIF NEW.status IN ('refunded', 'canceled') AND (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE public.commission_ledger
    SET status = 'clawed_back',
        reversed_at = NOW()
    WHERE order_id = NEW.id
      AND status IN ('pending', 'approved');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_orders_sync_commissions ON public.orders;
CREATE TRIGGER trg_orders_sync_commissions
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_order_commissions_trigger();
