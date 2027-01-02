-- Phase 6: Community Comments, Likes, Announcement-Only & Audience-Scoped Rooms, and Idempotent Post Scheduler

ALTER TABLE public.community_groups
  ADD COLUMN IF NOT EXISTS is_announcement_only BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS allowed_offer_ids UUID[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS excluded_offer_ids UUID[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS public.community_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "community_comments_select_all" ON public.community_comments;
CREATE POLICY "community_comments_select_all"
  ON public.community_comments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "community_comments_insert_auth" ON public.community_comments;
CREATE POLICY "community_comments_insert_auth"
  ON public.community_comments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE TABLE IF NOT EXISTS public.community_post_likes (
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

ALTER TABLE public.community_post_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "community_post_likes_select_all" ON public.community_post_likes;
CREATE POLICY "community_post_likes_select_all"
  ON public.community_post_likes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "community_post_likes_own" ON public.community_post_likes;
CREATE POLICY "community_post_likes_own"
  ON public.community_post_likes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Server-side announcement-only room enforcement (CE-11)
DROP POLICY IF EXISTS "community_posts_insert_auth" ON public.community_posts;
CREATE POLICY "community_posts_insert_auth"
  ON public.community_posts FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (
      public.is_admin()
      OR group_id IS NULL
      OR NOT EXISTS (
        SELECT 1 FROM public.community_groups g
        WHERE g.id = group_id AND g.is_announcement_only = true
      )
    )
  );

-- Idempotent Post Scheduler (CE-10)
CREATE TABLE IF NOT EXISTS public.scheduled_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES public.organizations(id),
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT 'Santosh Acharya',
  space_slug TEXT NOT NULL DEFAULT 'general',
  group_id UUID REFERENCES public.community_groups(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'published', 'canceled')),
  published_post_id UUID REFERENCES public.community_posts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.scheduled_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "scheduled_posts_admin_all" ON public.scheduled_posts;
CREATE POLICY "scheduled_posts_admin_all"
  ON public.scheduled_posts FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.publish_due_scheduled_posts()
RETURNS INTEGER AS $$
DECLARE
  v_row public.scheduled_posts%ROWTYPE;
  v_post_id UUID;
  v_published INTEGER := 0;
BEGIN
  FOR v_row IN
    SELECT *
    FROM public.scheduled_posts
    WHERE status = 'scheduled'
      AND scheduled_for <= NOW()
      AND published_post_id IS NULL
    FOR UPDATE SKIP LOCKED
  LOOP
    INSERT INTO public.community_posts (
      author_id, space_slug, group_id, author_name, author_initials, title, body
    )
    VALUES (
      v_row.author_id,
      v_row.space_slug,
      v_row.group_id,
      v_row.author_name,
      upper(left(v_row.author_name, 2)),
      v_row.title,
      v_row.body
    )
    RETURNING id INTO v_post_id;

    UPDATE public.scheduled_posts
    SET status = 'published', published_post_id = v_post_id
    WHERE id = v_row.id;

    v_published := v_published + 1;
  END LOOP;

  RETURN v_published;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
