-- Module 3b: Rich lesson media types, per-chapter resources, and Admin-managed /resources grid

DO $$
DECLARE
  c_name TEXT;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.lessons'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%media_type%';
  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.lessons DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS media_url TEXT,
  ADD COLUMN IF NOT EXISTS article_content TEXT,
  ADD COLUMN IF NOT EXISTS resources JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.community_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Community',
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  source_type TEXT NOT NULL DEFAULT 'community',
  badge_text TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.community_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "community_resources_select" ON public.community_resources;
CREATE POLICY "community_resources_select"
  ON public.community_resources FOR SELECT
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "community_resources_admin_all" ON public.community_resources;
CREATE POLICY "community_resources_admin_all"
  ON public.community_resources FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
