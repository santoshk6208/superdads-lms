-- ============================================================================
-- SuperDads Alliance (SDA) — 005: Site Branding, Admin Bootstrap, Storage & Deep Offer Builder
-- ============================================================================

-- 1. Auto-promote first user (or owner emails) to 'admin' so owner is never locked out
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_full_name TEXT;
  v_phone TEXT;
  v_has_admin BOOLEAN;
  v_role TEXT;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1));
  v_phone := COALESCE(NEW.raw_user_meta_data ->> 'phone', '');

  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') INTO v_has_admin;

  IF NOT v_has_admin
     OR lower(NEW.email) IN (
       'santosh@superdadsalliance.com',
       'support@santoshacharya.com',
       'santoshk.chitra@gmail.com'
     ) THEN
    v_role := 'admin';
  ELSE
    v_role := 'member';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (NEW.id, lower(NEW.email), v_full_name, v_phone, v_role)
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.profiles.full_name);

  INSERT INTO public.contacts (user_id, full_name, email, phone, source_checkout_slug, status)
  VALUES (NEW.id, v_full_name, lower(NEW.email), v_phone, 'direct-signup', 'lead')
  ON CONFLICT (email) DO UPDATE
    SET user_id = NEW.id,
        full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.contacts.full_name),
        phone = COALESCE(NULLIF(EXCLUDED.phone, ''), public.contacts.phone);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Promote any existing owner profile already in public.profiles
UPDATE public.profiles
SET role = 'admin'
WHERE lower(email) IN (
  'santosh@superdadsalliance.com',
  'support@santoshacharya.com',
  'santoshk.chitra@gmail.com'
);

-- 2. Customizable Site & Brand Settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  site_name TEXT NOT NULL DEFAULT 'SuperDads Alliance',
  tagline TEXT NOT NULL DEFAULT 'Family Emotional Leadership & Fatherhood LMS',
  logo_url TEXT DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#2563eb',
  nav_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  CREATE POLICY "site_settings_public_read" ON public.site_settings FOR SELECT USING (true);
  CREATE POLICY "site_settings_admin_all" ON public.site_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

INSERT INTO public.site_settings (id, site_name, tagline, logo_url, primary_color, nav_links)
VALUES (
  'default',
  'SuperDads Alliance',
  'Family Emotional Leadership & Fatherhood LMS',
  '',
  '#2563eb',
  '[{"label":"Dashboard","to":"/"},{"label":"Courses","to":"/courses"},{"label":"Community","to":"/community"},{"label":"Events","to":"/events"},{"label":"Resources","to":"/resources"}]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 3. Deep Checkout Page Customization Columns
ALTER TABLE public.checkout_pages
  ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cta_text TEXT NOT NULL DEFAULT 'Continue to Enrollment',
  ADD COLUMN IF NOT EXISTS allow_coupons BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_timer BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS timer_deadline TIMESTAMPTZ;

-- 4. Public Assets Storage Bucket (for Offer Banners, Logos, Course Thumbnails)
INSERT INTO storage.buckets (id, name, public)
VALUES ('sda-public-assets', 'sda-public-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  CREATE POLICY "public_assets_read" ON storage.objects
    FOR SELECT USING (bucket_id = 'sda-public-assets');
  CREATE POLICY "public_assets_admin_insert" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'sda-public-assets' AND auth.uid() IS NOT NULL);
  CREATE POLICY "public_assets_admin_update" ON storage.objects
    FOR UPDATE USING (bucket_id = 'sda-public-assets' AND public.is_admin());
  CREATE POLICY "public_assets_admin_delete" ON storage.objects
    FOR DELETE USING (bucket_id = 'sda-public-assets' AND public.is_admin());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
