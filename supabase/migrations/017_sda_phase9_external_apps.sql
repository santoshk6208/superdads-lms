-- Phase 9: External-App Registry & Short-Lived SSO Handoff Tokens (AC-10)

CREATE TABLE IF NOT EXISTS public.external_apps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('activation_hub', 'emotional_leadership', 'superdads_era', 'blog', 'youtube', 'instagram', 'custom')),
  launch_url TEXT NOT NULL,
  sso_mode TEXT NOT NULL DEFAULT 'link_only' CHECK (sso_mode IN ('link_only', 'signed_handoff')),
  required_offer_ids TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.external_apps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "external_apps_public_read" ON public.external_apps;
CREATE POLICY "external_apps_public_read"
  ON public.external_apps FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "external_apps_admin_all" ON public.external_apps;
CREATE POLICY "external_apps_admin_all"
  ON public.external_apps FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Short-lived single-use SSO handoff tokens (never reusable secrets)
CREATE TABLE IF NOT EXISTS public.sso_exchanges (
  token TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  app_slug TEXT NOT NULL REFERENCES public.external_apps(slug) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.sso_exchanges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sso_exchanges_owner_or_admin" ON public.sso_exchanges;
CREATE POLICY "sso_exchanges_owner_or_admin"
  ON public.sso_exchanges FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- Seed configurable ecosystem apps idempotently
INSERT INTO public.external_apps (slug, name, category, launch_url, sso_mode, is_active)
VALUES
  ('activation-hub', 'SuperDads Activation Hub', 'activation_hub', 'https://superdadsalliance.com', 'signed_handoff', true),
  ('emotional-leadership', 'Emotional Leadership', 'emotional_leadership', 'https://superdadsalliance.com', 'link_only', true),
  ('superdads-era', 'SuperDads Era', 'superdads_era', 'https://superdadsalliance.com', 'link_only', true),
  ('blog', 'SuperDads Blog', 'blog', 'https://superdadsalliance.com', 'link_only', true),
  ('youtube', 'SuperDads YouTube', 'youtube', 'https://youtube.com', 'link_only', true),
  ('instagram', 'SuperDads Instagram', 'instagram', 'https://instagram.com', 'link_only', true)
ON CONFLICT (slug) DO NOTHING;
