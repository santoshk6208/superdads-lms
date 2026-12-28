-- ============================================================================
-- SuperDads Alliance (SDA) — Phase 2 & 3 Schema & RLS Policies
-- Covers: Family Mirror Affiliates, Community Circles, Live Events,
--         Assignments, Certificates, Gamification, and Messaging Automation
-- ============================================================================

-- 1. Family Mirror Referral Attribution (Lifetime Contact Attribution)
ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS referred_by_code TEXT,
  ADD COLUMN IF NOT EXISTS referred_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE public.affiliate_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL UNIQUE,
  tier1_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 20.00,
  tier2_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  parent_affiliate_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  upi_or_bank TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.commission_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  tier INTEGER NOT NULL CHECK (tier IN (1, 2)),
  amount_paise INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'clawed_back')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.payout_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'processed', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Community Spaces, Posts, Comments & Live Events
CREATE TABLE public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  space_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.community_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.live_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  host_name TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  meeting_url TEXT NOT NULL,
  description TEXT
);

CREATE TABLE public.event_rsvps (
  event_id UUID NOT NULL REFERENCES public.live_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (event_id, user_id)
);

-- 3. Assignments & Certificates
CREATE TABLE public.assignment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  response_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

CREATE TABLE public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  certificate_code TEXT NOT NULL UNIQUE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);

-- 4. Gamification (Points & Badges)
CREATE TABLE public.points_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Email & WhatsApp Automation + Broadcasts
CREATE TABLE public.automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email')),
  trigger_event TEXT NOT NULL,
  template_preview TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE public.broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email')),
  audience TEXT NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.affiliate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "affiliates_own_read" ON public.affiliate_profiles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "commissions_own_read" ON public.commission_ledger
  FOR SELECT USING (affiliate_user_id = auth.uid() OR public.is_admin());
CREATE POLICY "payouts_own_all" ON public.payout_requests
  FOR ALL USING (affiliate_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "community_posts_auth_read" ON public.community_posts
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "community_posts_own_insert" ON public.community_posts
  FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "events_auth_read" ON public.live_events
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "rsvps_own_all" ON public.event_rsvps
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "assignments_own_all" ON public.assignment_submissions
  FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "certificates_own_read" ON public.certificates
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "points_own_read" ON public.points_ledger
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "automation_admin_all" ON public.automation_rules
  FOR ALL USING (public.is_admin());
CREATE POLICY "broadcasts_admin_all" ON public.broadcasts
  FOR ALL USING (public.is_admin());
