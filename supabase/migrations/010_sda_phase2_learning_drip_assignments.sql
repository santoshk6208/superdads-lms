-- Phase 2: 4-Mode Section Drip Scheduling & Private Assignment Attempts
-- Safe, additive migration preserving all existing sections, lessons, and progress.

-- 1. Section-level drip policy on public.modules (matches blueprint 4 observed modes)
ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS drip_mode TEXT NOT NULL DEFAULT 'none'
    CHECK (drip_mode IN ('none', 'previous_section', 'enrollment_offset', 'specific_date')),
  ADD COLUMN IF NOT EXISTS drip_offset_days INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS drip_release_at TIMESTAMPTZ;

-- 2. Private Assignment Attempts (strict owner + admin RLS; never in public feeds)
CREATE TABLE IF NOT EXISTS public.assignment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  response_text TEXT NOT NULL,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed')),
  feedback TEXT,
  graded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, lesson_id)
);

ALTER TABLE public.assignment_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "assignment_attempts_select_own_or_admin" ON public.assignment_attempts;
CREATE POLICY "assignment_attempts_select_own_or_admin"
  ON public.assignment_attempts FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "assignment_attempts_insert_own" ON public.assignment_attempts;
CREATE POLICY "assignment_attempts_insert_own"
  ON public.assignment_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "assignment_attempts_update_own_or_admin" ON public.assignment_attempts;
CREATE POLICY "assignment_attempts_update_own_or_admin"
  ON public.assignment_attempts FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());
