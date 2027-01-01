-- Coupons secret key flag + Live Events persistence + Zoom & Demio integration settings

ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS is_secret_key BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.live_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  host_name TEXT NOT NULL DEFAULT 'Santosh Acharya',
  date_label TEXT NOT NULL,
  time_label TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  platform TEXT NOT NULL DEFAULT 'manual',
  external_event_id TEXT,
  meeting_url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  rsvp_count INTEGER NOT NULL DEFAULT 0,
  attended_count INTEGER NOT NULL DEFAULT 0,
  replay_views INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.live_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "live_events_select" ON public.live_events;
CREATE POLICY "live_events_select"
  ON public.live_events FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "live_events_admin_all" ON public.live_events;
CREATE POLICY "live_events_admin_all"
  ON public.live_events FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.integration_settings (id, display_name, is_enabled, config)
VALUES
  ('zoom', 'Zoom Meetings & Webinars', false, '{"account_id": "", "client_id": "", "client_secret": ""}'::jsonb),
  ('demio', 'Demio Webinars', false, '{"api_key": "", "api_secret": ""}'::jsonb)
ON CONFLICT (id) DO NOTHING;
