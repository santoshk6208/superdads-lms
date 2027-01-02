-- Phase 8: Persistent Certificates, Theme Versions & Funnel Releases

-- 1. Persistent Certificates with Immutable Snapshots & Revocation
CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  certificate_code TEXT NOT NULL UNIQUE,
  recipient_name_snapshot TEXT NOT NULL,
  course_title_snapshot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  revoked_reason TEXT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  UNIQUE (user_id, course_id)
);

ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "certificates_owner_read" ON public.certificates;
CREATE POLICY "certificates_owner_read"
  ON public.certificates FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "certificates_owner_insert" ON public.certificates;
CREATE POLICY "certificates_owner_insert"
  ON public.certificates FOR INSERT
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "certificates_admin_all" ON public.certificates;
CREATE POLICY "certificates_admin_all"
  ON public.certificates FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. Theme Versions (Draft / Published / Rollback)
CREATE TABLE IF NOT EXISTS public.theme_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  version_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.theme_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "theme_versions_admin_all" ON public.theme_versions;
CREATE POLICY "theme_versions_admin_all"
  ON public.theme_versions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Funnel Releases (Versioned Static Funnel Snapshots)
CREATE TABLE IF NOT EXISTS public.funnel_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  slug TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, slug, version_number)
);

ALTER TABLE public.funnel_releases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "funnel_releases_public_read" ON public.funnel_releases;
CREATE POLICY "funnel_releases_public_read"
  ON public.funnel_releases FOR SELECT
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "funnel_releases_admin_all" ON public.funnel_releases;
CREATE POLICY "funnel_releases_admin_all"
  ON public.funnel_releases FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
