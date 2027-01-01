-- ============================================================================
-- SuperDads Alliance (SDA) — 006: Deep Course, Lesson Drip & Assignment Columns
-- ============================================================================

ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS drip_day INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS assignment_prompt TEXT;
