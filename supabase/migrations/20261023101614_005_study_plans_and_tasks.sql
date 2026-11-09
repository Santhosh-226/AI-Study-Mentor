/*
# Create study_plans and study_tasks tables

1. New Tables
- `study_plans` — AI-generated or user-created study schedules.
  - `id` (uuid, PK)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `title` (text)
  - `subject_id` (uuid, FK subjects, nullable)
  - `exam_date` (date, nullable)
  - `available_hours_per_week` (int, default 10)
  - `ai_generated` (boolean, default false)
  - `generation_settings` (jsonb, nullable) — params used by AI (difficulty, focus areas)
  - `created_at`, `updated_at`
- `study_tasks` — individual tasks within a plan.
  - `id` (uuid, PK)
  - `plan_id` (uuid, FK study_plans, ON DELETE CASCADE)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `subject_id` (uuid, FK subjects, nullable)
  - `title` (text)
  - `description` (text, nullable)
  - `scheduled_date` (date, nullable)
  - `duration_minutes` (int, default 60)
  - `is_completed` (boolean, default false)
  - `completed_at` (timestamptz, nullable)
  - `created_at`, `updated_at`

2. Security
- Enable RLS on both tables.
- study_plans: grant CRUD to authenticated, owner-scoped via user_id.
- study_tasks: grant CRUD to authenticated, owner-scoped via user_id (denormalized).
- Both have user_id DEFAULT auth.uid().

3. Indexes
- study_plans(user_id), study_tasks(plan_id), study_tasks(user_id), study_tasks(user_id, scheduled_date)
*/

-- ── study_plans ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS study_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  exam_date date,
  available_hours_per_week int NOT NULL DEFAULT 10,
  ai_generated boolean NOT NULL DEFAULT false,
  generation_settings jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE study_plans ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON study_plans TO authenticated;

DROP POLICY IF EXISTS "select_own_plans" ON study_plans;
CREATE POLICY "select_own_plans"
  ON study_plans FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_plans" ON study_plans;
CREATE POLICY "insert_own_plans"
  ON study_plans FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_plans" ON study_plans;
CREATE POLICY "update_own_plans"
  ON study_plans FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_plans" ON study_plans;
CREATE POLICY "delete_own_plans"
  ON study_plans FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_plans_user_id ON study_plans(user_id);

-- ── study_tasks ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS study_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  scheduled_date date,
  duration_minutes int NOT NULL DEFAULT 60,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE study_tasks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON study_tasks TO authenticated;

DROP POLICY IF EXISTS "select_own_tasks" ON study_tasks;
CREATE POLICY "select_own_tasks"
  ON study_tasks FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_tasks" ON study_tasks;
CREATE POLICY "insert_own_tasks"
  ON study_tasks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_tasks" ON study_tasks;
CREATE POLICY "update_own_tasks"
  ON study_tasks FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_tasks" ON study_tasks;
CREATE POLICY "delete_own_tasks"
  ON study_tasks FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_tasks_plan_id ON study_tasks(plan_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON study_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON study_tasks(user_id, scheduled_date);
