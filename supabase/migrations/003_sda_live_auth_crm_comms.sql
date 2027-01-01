-- ============================================================================
-- SuperDads Alliance (SDA) — 003: Live Auth Trigger, Admin RLS, CRM, Resend & Wati
-- ============================================================================

-- 1. Auto-create Profile & Contact when any user registers via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_full_name TEXT;
  v_phone TEXT;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1));
  v_phone := COALESCE(NEW.raw_user_meta_data ->> 'phone', '');

  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (NEW.id, lower(NEW.email), v_full_name, v_phone, 'member')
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Integration Settings (Razorpay, Resend, Wati, External CRM)
CREATE TABLE IF NOT EXISTS public.integration_settings (
  id TEXT PRIMARY KEY, -- 'razorpay' | 'resend' | 'wati' | 'crm'
  display_name TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Public/non-secret config (from_email, wati_endpoint, crm_webhook_url, razorpay_key_id)
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Communication & CRM Sync Logs
CREATE TABLE IF NOT EXISTS public.communication_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL CHECK (channel IN ('email_resend', 'whatsapp_wati', 'crm_webhook')),
  recipient TEXT NOT NULL,
  subject_or_template TEXT NOT NULL,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'queued')),
  provider_response JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_logs ENABLE ROW LEVEL SECURITY;

-- Admin full-access RLS policies across all operational tables
DO $$
BEGIN
  -- integration_settings & communication_logs
  CREATE POLICY "integrations_admin_all" ON public.integration_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "comm_logs_admin_all" ON public.communication_logs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE POLICY "courses_admin_all" ON public.courses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "modules_admin_all" ON public.modules FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "lessons_admin_all" ON public.lessons FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "flipbooks_admin_all" ON public.flipbook_resources FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "offers_admin_all" ON public.offers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "plans_admin_all" ON public.offer_payment_plans FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "offer_items_public_read" ON public.offer_items FOR SELECT USING (true);
  CREATE POLICY "offer_items_admin_all" ON public.offer_items FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "checkout_pages_admin_all" ON public.checkout_pages FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "coupons_public_read" ON public.coupons FOR SELECT USING (is_active = true OR public.is_admin());
  CREATE POLICY "coupons_admin_all" ON public.coupons FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "contacts_admin_all" ON public.contacts FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "entitlements_admin_all" ON public.entitlements FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "orders_admin_all" ON public.orders FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  CREATE POLICY "profiles_admin_all" ON public.profiles FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Seed Default Integration Placeholders
INSERT INTO public.integration_settings (id, display_name, is_enabled, config) VALUES
  ('razorpay', 'Razorpay Payment Gateway', false, '{"key_id": "", "mode": "test"}'::jsonb),
  ('resend', 'Resend Email Service', false, '{"from_email": "onboarding@superdadsalliance.com", "from_name": "SuperDads Alliance"}'::jsonb),
  ('wati', 'Wati WhatsApp Business', false, '{"endpoint": "", "default_template": "sda_welcome_access"}'::jsonb),
  ('crm', 'External CRM Webhook', false, '{"webhook_url": "", "sync_leads": true, "sync_orders": true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 5. Seed Initial Courses, Modules, Lessons, Flipbooks, Offer & Checkout Pages (idempotent)
INSERT INTO public.courses (id, slug, title, subtitle, description, thumbnail_url, instructor_name, is_published) VALUES
  ('11111111-1111-1111-1111-111111111101', 'superdads-initiation', 'SuperDads Initiation', 'Build unshakeable presence, emotional regulation, and daily fatherhood rituals.', 'A structured pathway designed for modern fathers balancing high-stakes careers with deep family presence.', '/images/course-arch.jpg', 'Santosh', true),
  ('11111111-1111-1111-1111-111111111102', 'the-present-father', 'The Present Father', 'Practical playbooks for early childhood bonding, listening, and repair.', 'Deep-dive audio and video modules for fathers of ages 0–10.', '/images/course-design.jpg', 'Santosh', true),
  ('11111111-1111-1111-1111-111111111103', 'money-habits-for-families', 'Money Habits for Families', 'Build transparent family budgets, education funds, and values around wealth.', 'Teach financial stewardship and remove money stress from the household.', '/images/course-ai.jpg', 'Santosh', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.modules (id, course_id, title, position) VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Section 1 · Identity', 1),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'Module 1 · Connection Labs', 1),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', 'Module 1 · Family Cashflow', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lessons (id, module_id, course_id, title, summary, vimeo_video_id, duration_seconds, position, is_preview, key_takeaways) VALUES
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Mission 1: The Foundation', 'Define the kind of father you want to be and set three non-negotiables.', '76979871', 760, 1, true, '["Write your 3 non-negotiable family anchors","Separate work transition from bedtime"]'::jsonb),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Phone-Free Evenings', 'Create a physical dock and 45-minute undivided attention window.', '76979871', 390, 2, false, '["Park phone outside living room 7:30-8:30 PM"]'::jsonb),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'The 5-Minute Connection Lab', 'Practice active emotional listening before bedtime.', '76979871', 540, 1, true, '["Ask one open curiosity question instead of fixing"]'::jsonb),
  ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', 'The 3-Bucket Household System', 'Structure fixed needs, experiences, and long-term compounding.', '76979871', 610, 1, true, '["Automate monthly family investing"]'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.offers (id, slug, name, description, is_free, is_active) VALUES
  ('44444444-4444-4444-4444-444444444401', 'alliance-gold-bundle', 'SuperDads Alliance — Gold Tier Bundle', 'Unlocks all 3 flagship pathways + flipbook manuals + weekly live circles.', false, true),
  ('44444444-4444-4444-4444-444444444402', 'present-father-free-starter', 'The Present Father — Free Starter Pass', 'Free lead-magnet offer granting instant access to The Present Father.', true, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.offer_payment_plans (id, offer_id, label, plan_type, amount_paise, installment_count, is_default, position) VALUES
  ('55555555-5555-5555-5555-555555555501', '44444444-4444-4444-4444-444444444401', 'One-Time Full Access', 'one_time', 1769900, 1, true, 1),
  ('55555555-5555-5555-5555-555555555502', '44444444-4444-4444-4444-444444444401', '3 Monthly EMIs (Razorpay Subscription)', 'emi_subscription', 620000, 3, false, 2),
  ('55555555-5555-5555-5555-555555555503', '44444444-4444-4444-4444-444444444402', 'Free Instant Access', 'free', 0, 1, true, 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.offer_items (id, offer_id, item_type, course_id) VALUES
  ('66666666-6666-6666-6666-666666666601', '44444444-4444-4444-4444-444444444401', 'course', '11111111-1111-1111-1111-111111111101'),
  ('66666666-6666-6666-6666-666666666602', '44444444-4444-4444-4444-444444444401', 'course', '11111111-1111-1111-1111-111111111102'),
  ('66666666-6666-6666-6666-666666666603', '44444444-4444-4444-4444-444444444401', 'course', '11111111-1111-1111-1111-111111111103'),
  ('66666666-6666-6666-6666-666666666604', '44444444-4444-4444-4444-444444444402', 'course', '11111111-1111-1111-1111-111111111102')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.checkout_pages (id, slug, offer_id, headline, subheadline, banner_url, description, is_published) VALUES
  ('77777777-7777-7777-7777-777777777701', 'alliance-gold', '44444444-4444-4444-4444-444444444401', 'Join SuperDads Alliance — Gold Tier', 'Unlock all 3 core pathways, flipbook manuals, and weekly live circles.', '/images/course-arch.jpg', 'Choose One-Time full payment or 3 easy monthly EMIs via Razorpay.', true),
  ('77777777-7777-7777-7777-777777777702', 'free-starter', '44444444-4444-4444-4444-444444444402', 'Claim Your Free Present Father Starter Pass', 'Enter your details below to unlock immediate access—no card required.', '/images/course-design.jpg', 'Includes The 5-Minute Connection Lab.', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.coupons (id, code, discount_type, discount_value, is_active) VALUES
  ('88888888-8888-8888-8888-888888888801', 'SDA20', 'percent', 20, true),
  ('88888888-8888-8888-8888-888888888802', 'WELCOME1500', 'flat_paise', 150000, true)
ON CONFLICT (code) DO NOTHING;
