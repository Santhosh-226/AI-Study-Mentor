/*
# Create notifications table, RLS policies, indexes, and Realtime publication

1. New Table
- `notifications` — in-app user notifications persisted across sessions.
  - `id` (uuid, PK)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `title` (text, NOT NULL)
  - `message` (text, NOT NULL)
  - `type` (text, NOT NULL): 'task' | 'quiz' | 'document' | 'flashcard' | 'streak' | 'security' | 'info'
  - `is_read` (boolean, NOT NULL, DEFAULT false)
  - `related_route` (text, nullable)
  - `dedup_key` (text, nullable) — prevents duplicate notifications for the same event
  - `created_at` (timestamptz, NOT NULL, DEFAULT now())

2. Security
- Enable RLS on `notifications`.
- Grant SELECT, INSERT, UPDATE, DELETE to authenticated, owner-scoped via `auth.uid() = user_id`.

3. Indexes & Realtime
- `idx_notifications_user_created(user_id, created_at DESC)`
- `idx_notifications_user_unread(user_id, is_read) WHERE is_read = false`
- `uq_notifications_user_dedup(user_id, dedup_key) WHERE dedup_key IS NOT NULL`
- Add `public.notifications` to `supabase_realtime` publication.
*/

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('task', 'quiz', 'document', 'flashcard', 'streak', 'security', 'info')),
  is_read boolean NOT NULL DEFAULT false,
  related_route text,
  dedup_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;

DROP POLICY IF EXISTS "select_own_notifications" ON public.notifications;
CREATE POLICY "select_own_notifications"
  ON public.notifications FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_notifications" ON public.notifications;
CREATE POLICY "insert_own_notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_notifications" ON public.notifications;
CREATE POLICY "update_own_notifications"
  ON public.notifications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_notifications" ON public.notifications;
CREATE POLICY "delete_own_notifications"
  ON public.notifications FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, is_read)
  WHERE is_read = false;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_user_dedup
  ON public.notifications(user_id, dedup_key)
  WHERE dedup_key IS NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
