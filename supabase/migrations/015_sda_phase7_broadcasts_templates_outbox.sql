-- Phase 7: Broadcasts, Message Templates, Broadcast Deliveries & Outbox Retry Worker

-- 1. Message Templates (Resend Email & Wati WhatsApp)
CREATE TABLE IF NOT EXISTS public.message_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  name TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email_resend', 'whatsapp_wati')),
  trigger_event TEXT NOT NULL DEFAULT 'manual' CHECK (trigger_event IN ('manual', 'order_paid', 'order_refunded', 'event_reminder', 'lead_captured')),
  subject_or_template TEXT NOT NULL,
  body TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "message_templates_admin_all" ON public.message_templates;
CREATE POLICY "message_templates_admin_all"
  ON public.message_templates FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. Broadcasts
CREATE TABLE IF NOT EXISTS public.broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  title TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email_resend', 'whatsapp_wati')),
  template_id UUID REFERENCES public.message_templates(id) ON DELETE SET NULL,
  subject_or_template TEXT NOT NULL,
  body TEXT NOT NULL,
  include_offer_ids TEXT[] NOT NULL DEFAULT '{}',
  exclude_offer_ids TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('draft', 'queued', 'sent', 'failed')),
  total_targeted INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  suppressed_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "broadcasts_admin_all" ON public.broadcasts;
CREATE POLICY "broadcasts_admin_all"
  ON public.broadcasts FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Broadcast Deliveries (Idempotent per broadcast + recipient)
CREATE TABLE IF NOT EXISTS public.broadcast_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broadcast_id UUID NOT NULL REFERENCES public.broadcasts(id) ON DELETE CASCADE,
  contact_id TEXT NOT NULL,
  recipient TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'suppressed', 'failed', 'queued')),
  provider_response JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (broadcast_id, recipient)
);

ALTER TABLE public.broadcast_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "broadcast_deliveries_admin_all" ON public.broadcast_deliveries;
CREATE POLICY "broadcast_deliveries_admin_all"
  ON public.broadcast_deliveries FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Outbox Events retry & error tracking columns
ALTER TABLE public.outbox_events
  ADD COLUMN IF NOT EXISTS last_error TEXT,
  ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS max_attempts INTEGER NOT NULL DEFAULT 5;

DROP POLICY IF EXISTS "outbox_events_admin_all" ON public.outbox_events;
CREATE POLICY "outbox_events_admin_all"
  ON public.outbox_events FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Seed default automation templates idempotently
INSERT INTO public.message_templates (name, channel, trigger_event, subject_or_template, body, is_active)
SELECT 'Welcome Email on Paid Order', 'email_resend', 'order_paid', 'Welcome to {{offer_title}} — SuperDads Alliance',
       'Hi {{name}}, your access to {{offer_title}} is now active. Log in to your SuperDads dashboard to start your first lesson.', true
WHERE NOT EXISTS (
  SELECT 1 FROM public.message_templates WHERE trigger_event = 'order_paid' AND channel = 'email_resend'
);

INSERT INTO public.message_templates (name, channel, trigger_event, subject_or_template, body, is_active)
SELECT 'Welcome WhatsApp on Paid Order', 'whatsapp_wati', 'order_paid', 'sda_welcome_access',
       'Hi {{name}}, welcome to {{offer_title}}! Your SuperDads Alliance access is unlocked.', true
WHERE NOT EXISTS (
  SELECT 1 FROM public.message_templates WHERE trigger_event = 'order_paid' AND channel = 'whatsapp_wati'
);
