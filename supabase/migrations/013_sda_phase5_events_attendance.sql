-- Phase 5: Event Registrations, Attendance Intervals, Reminder Revision Cancellation

ALTER TABLE public.live_events
  ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'rescheduled', 'canceled', 'completed'));

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  event_id UUID NOT NULL REFERENCES public.live_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  state TEXT NOT NULL DEFAULT 'registered' CHECK (state IN ('registered', 'canceled')),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, user_id)
);

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "event_registrations_own_or_admin" ON public.event_registrations;
CREATE POLICY "event_registrations_own_or_admin"
  ON public.event_registrations FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE TABLE IF NOT EXISTS public.attendance_intervals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  event_id UUID NOT NULL REFERENCES public.live_events(id) ON DELETE CASCADE,
  participant_email TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ NOT NULL,
  left_at TIMESTAMPTZ NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('zoom', 'demio', 'manual')),
  UNIQUE (event_id, participant_email, joined_at)
);

ALTER TABLE public.attendance_intervals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "attendance_intervals_admin_select" ON public.attendance_intervals;
CREATE POLICY "attendance_intervals_admin_select"
  ON public.attendance_intervals FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TABLE IF NOT EXISTS public.event_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  event_id UUID NOT NULL REFERENCES public.live_events(id) ON DELETE CASCADE,
  event_revision INTEGER NOT NULL DEFAULT 1,
  remind_at TIMESTAMPTZ NOT NULL,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'whatsapp')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'canceled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.event_reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "event_reminders_admin_all" ON public.event_reminders;
CREATE POLICY "event_reminders_admin_all"
  ON public.event_reminders FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.toggle_event_rsvp(p_event_id UUID)
RETURNS TABLE (rsvped BOOLEAN, rsvp_count INTEGER) AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing TEXT;
  v_next_rsvped BOOLEAN;
  v_count INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT state INTO v_existing
  FROM public.event_registrations
  WHERE event_id = p_event_id AND user_id = v_uid;

  IF v_existing = 'registered' THEN
    UPDATE public.event_registrations
    SET state = 'canceled'
    WHERE event_id = p_event_id AND user_id = v_uid;
    v_next_rsvped := false;
  ELSE
    INSERT INTO public.event_registrations (event_id, user_id, state)
    VALUES (p_event_id, v_uid, 'registered')
    ON CONFLICT (event_id, user_id)
    DO UPDATE SET state = 'registered', registered_at = NOW();
    v_next_rsvped := true;
  END IF;

  SELECT COUNT(*)::INTEGER INTO v_count
  FROM public.event_registrations
  WHERE event_id = p_event_id AND state = 'registered';

  UPDATE public.live_events
  SET rsvp_count = v_count
  WHERE id = p_event_id;

  RETURN QUERY SELECT v_next_rsvped, v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.cancel_stale_event_reminders(p_event_id UUID, p_new_revision INTEGER)
RETURNS INTEGER AS $$
DECLARE
  v_canceled INTEGER;
BEGIN
  UPDATE public.event_reminders
  SET status = 'canceled'
  WHERE event_id = p_event_id
    AND status = 'queued'
    AND (event_revision < p_new_revision OR EXISTS (
      SELECT 1 FROM public.live_events WHERE id = p_event_id AND status = 'canceled'
    ));
  GET DIAGNOSTICS v_canceled = ROW_COUNT;
  RETURN v_canceled;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
