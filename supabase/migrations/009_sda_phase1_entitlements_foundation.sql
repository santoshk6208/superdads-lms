-- Phase 1 Foundation: Organizations, Audit Logs, Multi-Source Entitlements, and Enrollments
-- Safe, non-destructive migration: preserves all existing profiles, courses, offers, orders, and entitlements.

-- 1. Organization Boundary (Single Org by default, ready for multi-org)
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  default_currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.organizations (id, slug, name, timezone, default_currency)
VALUES ('00000000-0000-0000-0000-000000000001', 'superdads-alliance', 'SuperDads Alliance', 'Asia/Kolkata', 'INR')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "organizations_select_all" ON public.organizations;
CREATE POLICY "organizations_select_all"
  ON public.organizations FOR SELECT
  USING (true);

-- 2. Append-only Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

-- 3. Upgrade public.entitlements to support multiple independent grants per user & course
DO $$
DECLARE
  c_name TEXT;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.entitlements'::regclass
    AND contype = 'u'
    AND pg_get_constraintdef(oid) ILIKE '%user_id, course_id%';
  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.entitlements DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

ALTER TABLE public.entitlements
  ADD COLUMN IF NOT EXISTS organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'admin' CHECK (source_type IN ('order', 'admin', 'free_signup', 'subscription')),
  ADD COLUMN IF NOT EXISTS source_id TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoke_reason TEXT;

UPDATE public.entitlements
SET
  source_type = CASE WHEN order_id IS NOT NULL THEN 'order' ELSE 'admin' END,
  source_id = COALESCE(order_id::text, offer_id::text, id::text)
WHERE source_id = '';

CREATE UNIQUE INDEX IF NOT EXISTS entitlements_unique_source_idx
  ON public.entitlements (user_id, course_id, source_type, source_id);

CREATE INDEX IF NOT EXISTS entitlements_user_course_active_idx
  ON public.entitlements (user_id, course_id, status, starts_at, expires_at);

-- 4. Separate Enrollments table (learner relationship, progress & immutable drip anchor)
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  first_eligible_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  drip_anchor_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'completed', 'paused')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_id)
);

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "enrollments_select_own_or_admin" ON public.enrollments;
CREATE POLICY "enrollments_select_own_or_admin"
  ON public.enrollments FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Backfill enrollments from existing active entitlements
INSERT INTO public.enrollments (organization_id, user_id, course_id, first_eligible_at, drip_anchor_at)
SELECT DISTINCT
  e.organization_id,
  e.user_id,
  e.course_id,
  MIN(e.granted_at) OVER (PARTITION BY e.user_id, e.course_id),
  MIN(e.granted_at) OVER (PARTITION BY e.user_id, e.course_id)
FROM public.entitlements e
WHERE e.status = 'active'
ON CONFLICT (user_id, course_id) DO NOTHING;

-- 5. Server-side Entitlement Resolver & Grant/Revoke Functions
CREATE OR REPLACE FUNCTION public.resolve_course_access(p_user_id UUID, p_course_id UUID)
RETURNS TABLE (
  allowed BOOLEAN,
  reason_code TEXT,
  active_grant_count INTEGER,
  drip_anchor_at TIMESTAMPTZ
) AS $$
DECLARE
  v_is_admin BOOLEAN;
  v_grant_count INTEGER;
  v_anchor TIMESTAMPTZ;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = p_user_id AND role = 'admin'
  ) INTO v_is_admin;

  IF v_is_admin THEN
    RETURN QUERY SELECT true, 'ADMIN_ROLE'::TEXT, 1, NOW();
    RETURN;
  END IF;

  SELECT COUNT(*)::INTEGER
  INTO v_grant_count
  FROM public.entitlements e
  WHERE e.user_id = p_user_id
    AND e.course_id = p_course_id
    AND e.status = 'active'
    AND e.revoked_at IS NULL
    AND e.starts_at <= NOW()
    AND (e.expires_at IS NULL OR e.expires_at > NOW());

  SELECT en.drip_anchor_at
  INTO v_anchor
  FROM public.enrollments en
  WHERE en.user_id = p_user_id AND en.course_id = p_course_id
  LIMIT 1;

  IF v_grant_count > 0 THEN
    RETURN QUERY SELECT true, 'ACTIVE_GRANT'::TEXT, v_grant_count, COALESCE(v_anchor, NOW());
  ELSE
    RETURN QUERY SELECT false, 'NO_ACTIVE_GRANT'::TEXT, 0, v_anchor;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.grant_course_entitlement(
  p_user_id UUID,
  p_course_id UUID,
  p_offer_id UUID,
  p_order_id UUID,
  p_source_type TEXT,
  p_source_id TEXT,
  p_starts_at TIMESTAMPTZ DEFAULT NOW(),
  p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_entitlement_id UUID;
BEGIN
  INSERT INTO public.entitlements (
    user_id, course_id, offer_id, order_id, source_type, source_id,
    status, granted_at, starts_at, expires_at, revoked_at, revoke_reason
  )
  VALUES (
    p_user_id, p_course_id, p_offer_id, p_order_id, p_source_type, p_source_id,
    'active', NOW(), COALESCE(p_starts_at, NOW()), p_expires_at, NULL, NULL
  )
  ON CONFLICT (user_id, course_id, source_type, source_id)
  DO UPDATE SET
    status = 'active',
    expires_at = COALESCE(EXCLUDED.expires_at, public.entitlements.expires_at),
    revoked_at = NULL,
    revoke_reason = NULL
  RETURNING id INTO v_entitlement_id;

  INSERT INTO public.enrollments (user_id, course_id, first_eligible_at, drip_anchor_at)
  VALUES (p_user_id, p_course_id, NOW(), NOW())
  ON CONFLICT (user_id, course_id) DO NOTHING;

  RETURN v_entitlement_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.revoke_entitlement_source(
  p_user_id UUID,
  p_course_id UUID,
  p_source_type TEXT,
  p_source_id TEXT,
  p_reason TEXT DEFAULT 'revoked'
)
RETURNS INTEGER AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  UPDATE public.entitlements
  SET
    status = 'revoked',
    revoked_at = NOW(),
    revoke_reason = p_reason
  WHERE user_id = p_user_id
    AND course_id = p_course_id
    AND source_type = p_source_type
    AND source_id = p_source_id
    AND status = 'active';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
