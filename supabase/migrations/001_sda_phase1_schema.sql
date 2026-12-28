-- ============================================================================
-- SuperDads Alliance (SDA) — Phase 1 Offer-Centric Schema & RLS Policies
-- Target: Lovable Cloud / Supabase PostgreSQL
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  phone TEXT, -- E.164 format (+91XXXXXXXXXX) for Razorpay UPI/SMS
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Contacts (Leads captured at Step 1 of Checkout + Converted Members)
CREATE TABLE public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  source_checkout_slug TEXT,
  status TEXT NOT NULL DEFAULT 'lead' CHECK (status IN ('lead', 'customer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Courses, Modules, Lessons & Flipbook Resources
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  thumbnail_url TEXT,
  instructor_name TEXT NOT NULL DEFAULT 'Santosh',
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT,
  vimeo_video_id TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 1,
  is_preview BOOLEAN NOT NULL DEFAULT false,
  key_takeaways JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Non-downloadable Flipbook PDF Resources (wolki.in style reader)
CREATE TABLE public.flipbook_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  page_count INTEGER NOT NULL DEFAULT 1,
  pages JSONB NOT NULL DEFAULT '[]'::jsonb, -- Rendered page image/text payloads (never raw PDF download)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Memberships (Bundles of Courses, e.g., Silver / Gold / Diamond)
CREATE TABLE public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tier_badge TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.membership_courses (
  membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  PRIMARY KEY (membership_id, course_id)
);

-- 5. Offers (CORE ENTITY: what is sold + payment plans + what it grants)
CREATE TABLE public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_free BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Multiple payment plans per Offer (Free, One-Time, or EMI/Razorpay Subscription)
CREATE TABLE public.offer_payment_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  label TEXT NOT NULL, -- e.g. "Full Pay" or "3 Monthly EMIs"
  plan_type TEXT NOT NULL CHECK (plan_type IN ('free', 'one_time', 'emi_subscription')),
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  installment_count INTEGER NOT NULL DEFAULT 1,
  razorpay_plan_id TEXT, -- Required when plan_type = 'emi_subscription'
  is_default BOOLEAN NOT NULL DEFAULT false,
  position INTEGER NOT NULL DEFAULT 1
);

-- Items granted by an Offer (Courses and/or Memberships)
CREATE TABLE public.offer_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('course', 'membership')),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  membership_id UUID REFERENCES public.memberships(id) ON DELETE CASCADE
);

-- 6. Coupons & Countdown Timers (Server-enforced)
CREATE TABLE public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat_paise')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  offer_id UUID REFERENCES public.offers(id) ON DELETE CASCADE, -- NULL = all offers
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.countdown_timers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  timer_type TEXT NOT NULL CHECK (timer_type IN ('fixed', 'evergreen')),
  fixed_deadline TIMESTAMPTZ,
  evergreen_hours INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 7. Checkout Pages (Presentation layer linked to an Offer)
CREATE TABLE public.checkout_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE RESTRICT,
  headline TEXT NOT NULL,
  subheadline TEXT,
  banner_url TEXT,
  description TEXT,
  timer_id UUID REFERENCES public.countdown_timers(id) ON DELETE SET NULL,
  post_payment_redirect_url TEXT, -- Custom forwarding URL after Razorpay confirmation
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Orders (Immutable price, coupon, tax & Razorpay snapshot)
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE RESTRICT,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE RESTRICT,
  payment_plan_id UUID NOT NULL REFERENCES public.offer_payment_plans(id) ON DELETE RESTRICT,
  checkout_page_id UUID REFERENCES public.checkout_pages(id) ON DELETE SET NULL,
  coupon_code TEXT,
  base_amount_paise INTEGER NOT NULL,
  discount_paise INTEGER NOT NULL DEFAULT 0,
  tax_paise INTEGER NOT NULL DEFAULT 0,
  final_amount_paise INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  razorpay_order_id TEXT UNIQUE,
  razorpay_subscription_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  receipt_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Entitlements (Authoritative Access Record per Course/Membership)
CREATE TABLE public.entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE RESTRICT,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  UNIQUE(user_id, course_id)
);

-- 10. Lesson Progress
CREATE TABLE public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT false,
  watched_seconds INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

-- 11. Webhook Events (Idempotency Ledger)
CREATE TABLE public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_status TEXT NOT NULL DEFAULT 'success' CHECK (processed_status IN ('success', 'failed', 'ignored')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flipbook_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_payment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkout_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Helper: check admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Profiles: own read/update, admin full
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Courses & Modules: published public, admin all
CREATE POLICY "courses_public_read" ON public.courses
  FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "modules_public_read" ON public.modules
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND (c.is_published = true OR public.is_admin()))
  );

-- Lessons: preview public OR active entitlement OR admin
CREATE POLICY "lessons_gated_read" ON public.lessons
  FOR SELECT USING (
    is_preview = true
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.entitlements e
      WHERE e.user_id = auth.uid()
        AND e.course_id = lessons.course_id
        AND e.status = 'active'
    )
  );

-- Flipbook Resources: active entitlement OR admin
CREATE POLICY "flipbooks_gated_read" ON public.flipbook_resources
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.entitlements e
      WHERE e.user_id = auth.uid()
        AND e.course_id = flipbook_resources.course_id
        AND e.status = 'active'
    )
  );

-- Offers, Payment Plans, Checkout Pages: public read when active/published
CREATE POLICY "offers_public_read" ON public.offers
  FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "plans_public_read" ON public.offer_payment_plans
  FOR SELECT USING (true);
CREATE POLICY "checkout_pages_public_read" ON public.checkout_pages
  FOR SELECT USING (is_published = true OR public.is_admin());

-- Orders & Entitlements: own read, server-only writes
CREATE POLICY "orders_own_read" ON public.orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "entitlements_own_read" ON public.entitlements
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

-- Lesson Progress: own CRUD
CREATE POLICY "progress_own_all" ON public.lesson_progress
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Contacts & Webhook Events: admin only (server functions use service_role)
CREATE POLICY "contacts_admin_read" ON public.contacts
  FOR SELECT USING (public.is_admin());
CREATE POLICY "webhooks_admin_read" ON public.webhook_events
  FOR SELECT USING (public.is_admin());
