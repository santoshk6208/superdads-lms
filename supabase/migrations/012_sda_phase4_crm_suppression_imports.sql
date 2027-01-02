-- Phase 4: Channel Suppression (Email & WhatsApp) and Staged CSV Import Audit

CREATE TABLE IF NOT EXISTS public.communication_suppressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  identifier TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT 'user_unsubscribed',
  source TEXT NOT NULL DEFAULT 'user_unsubscribe' CHECK (source IN ('user_unsubscribe', 'admin', 'bounce', 'complaint')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, channel, identifier)
);

ALTER TABLE public.communication_suppressions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "suppressions_select_admin_or_own" ON public.communication_suppressions;
CREATE POLICY "suppressions_select_admin_or_own"
  ON public.communication_suppressions FOR SELECT
  USING (
    public.is_admin()
    OR (channel = 'email' AND lower(identifier) = lower(COALESCE(auth.jwt()->>'email', '')))
  );

DROP POLICY IF EXISTS "suppressions_manage_admin_or_own" ON public.communication_suppressions;
CREATE POLICY "suppressions_manage_admin_or_own"
  ON public.communication_suppressions FOR ALL
  USING (
    public.is_admin()
    OR (channel = 'email' AND lower(identifier) = lower(COALESCE(auth.jwt()->>'email', '')))
  )
  WITH CHECK (
    public.is_admin()
    OR (channel = 'email' AND lower(identifier) = lower(COALESCE(auth.jwt()->>'email', '')))
  );

CREATE TABLE IF NOT EXISTS public.import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  valid_rows INTEGER NOT NULL DEFAULT 0,
  skipped_rows INTEGER NOT NULL DEFAULT 0,
  suppressed_preserved INTEGER NOT NULL DEFAULT 0,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.import_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "import_batches_admin_all" ON public.import_batches;
CREATE POLICY "import_batches_admin_all"
  ON public.import_batches FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.is_suppressed(p_channel TEXT, p_identifier TEXT)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.communication_suppressions
    WHERE channel = p_channel
      AND lower(btrim(identifier)) = lower(btrim(p_identifier))
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;
