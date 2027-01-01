-- ============================================================================
-- SuperDads Alliance (SDA) — 004: Live Multi-Group Community + AWS S3 Media
-- ============================================================================

-- 1. Community Groups (Admin can create multiple groups/circles, optionally Offer-gated)
CREATE TABLE IF NOT EXISTS public.community_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL, -- NULL = all members
  is_private BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.community_posts
  ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES public.community_groups(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS author_name TEXT,
  ADD COLUMN IF NOT EXISTS author_initials TEXT;

-- 2. Audio / Voice & AWS S3 Media Keys on Lessons and Flipbooks
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS media_type TEXT NOT NULL DEFAULT 'video' CHECK (media_type IN ('video', 'audio', 'flipbook')),
  ADD COLUMN IF NOT EXISTS s3_audio_key TEXT;

ALTER TABLE public.flipbook_resources
  ADD COLUMN IF NOT EXISTS s3_pdf_key TEXT;

-- 3. RLS for Community Groups & Comments
ALTER TABLE public.community_groups ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  CREATE POLICY "community_groups_auth_read" ON public.community_groups
    FOR SELECT USING (auth.uid() IS NOT NULL);
  CREATE POLICY "community_groups_admin_all" ON public.community_groups
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "community_comments_auth_read" ON public.community_comments
    FOR SELECT USING (auth.uid() IS NOT NULL);
  CREATE POLICY "community_comments_own_insert" ON public.community_comments
    FOR INSERT WITH CHECK (auth.uid() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Seed Default Community Groups & AWS S3 Integration
INSERT INTO public.community_groups (slug, name, description, is_private) VALUES
  ('general-alliance', 'General Alliance', 'Main circle for announcements, introductions, and daily check-ins.', false),
  ('fatherhood-wins', 'Fatherhood Wins', 'Celebrate small daily breakthroughs with your kids and partner.', false),
  ('accountability', 'Accountability', 'Weekly 3-non-negotiable check-ins and streak partners.', false),
  ('gold-inner-circle', 'Gold Inner Circle', 'Private mastermind group for Gold Tier members.', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.integration_settings (id, display_name, is_enabled, config) VALUES
  ('aws_s3', 'AWS S3 Media Storage (eBooks & Voice)', false, '{"bucket": "sda-private-media", "region": "ap-south-1", "cloudfront_domain": ""}'::jsonb)
ON CONFLICT (id) DO NOTHING;
