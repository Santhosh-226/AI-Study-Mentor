/*
# Create study_activity table

1. New Table
- `study_activity` — append-only log of user study actions for streak/progress analytics.
  - `id` (uuid, PK)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `activity_type` (text): 'document_upload' | 'chat_message' | 'quiz_attempt' | 'task_completed' | 'plan_created'
  - `reference_id` (uuid, nullable) — ID of related entity (document, quiz, task, etc.)
  - `metadata` (jsonb, nullable) — extra context (e.g. score, duration)
  - `created_at` (timestamp)

2. Security
- Enable RLS.
- Grant SELECT, INSERT to authenticated (no UPDATE/DELETE — append-only activity log).
- Owner-scoped via user_id = auth.uid().

3. Indexes
- study_activity(user_id) for fetching a user's activity.
- study_activity(user_id, activity_type) for filtered stats.
- study_activity(user_id, created_at) for streak/date-range queries.
*/

CREATE TABLE IF NOT EXISTS study_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  reference_id uuid,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE study_activity ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON study_activity TO authenticated;

DROP POLICY IF EXISTS "select_own_activity" ON study_activity;
CREATE POLICY "select_own_activity"
  ON study_activity FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_activity" ON study_activity;
CREATE POLICY "insert_own_activity"
  ON study_activity FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_activity_user_id ON study_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_user_type ON study_activity(user_id, activity_type);
CREATE INDEX IF NOT EXISTS idx_activity_user_created ON study_activity(user_id, created_at);
