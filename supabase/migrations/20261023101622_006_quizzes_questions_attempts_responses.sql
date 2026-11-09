/*
# Create quizzes, quiz_questions, quiz_attempts, and quiz_responses tables

1. New Tables
- `quizzes` — generated quizzes, owned by a user.
  - `id` (uuid, PK)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `title` (text)
  - `document_id` (uuid, FK documents, nullable)
  - `subject_id` (uuid, FK subjects, nullable)
  - `quiz_type` (text): 'mcq' | 'flashcard' | 'mock_test'
  - `difficulty` (text): 'easy' | 'medium' | 'hard'
  - `question_count` (int, default 5)
  - `generation_settings` (jsonb, nullable) — params used by AI
  - `created_at`, `updated_at`
- `quiz_questions` — questions belonging to a quiz.
  - `id` (uuid, PK)
  - `quiz_id` (uuid, FK quizzes, ON DELETE CASCADE)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `question_type` (text): 'mcq' | 'flashcard'
  - `question` (text)
  - `options` (jsonb, nullable) — array of answer options for MCQ
  - `correct_answer` (text) — index or text of correct option (server-validated, not client-trusted)
  - `explanation` (text, nullable)
  - `flashcard_front` / `flashcard_back` (text, nullable) — for flashcard type
  - `created_at`
- `quiz_attempts` — a user's attempt at a quiz.
  - `id` (uuid, PK)
  - `quiz_id` (uuid, FK quizzes, ON DELETE CASCADE)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `score` (int, nullable) — calculated server-side, never client-submitted
  - `total_questions` (int)
  - `correct_count` (int, nullable)
  - `time_spent_seconds` (int, nullable)
  - `started_at`, `completed_at` (timestamps)
  - `created_at`
- `quiz_responses` — individual question responses in an attempt.
  - `id` (uuid, PK)
  - `attempt_id` (uuid, FK quiz_attempts, ON DELETE CASCADE)
  - `question_id` (uuid, FK quiz_questions, ON DELETE CASCADE)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `selected_answer` (text, nullable)
  - `is_correct` (boolean, nullable) — server-validated
  - `time_spent_seconds` (int, nullable)
  - `created_at`

2. Security
- Enable RLS on all four tables.
- All tables: grant CRUD to authenticated, owner-scoped via user_id = auth.uid().
- quiz_questions: grant SELECT, INSERT, UPDATE, DELETE to authenticated (questions can be edited/deleted by owner).
- quiz_attempts: grant SELECT, INSERT, UPDATE to authenticated (no DELETE — preserve attempt history). Score is NOT client-settable via RLS alone but will be enforced via SECURITY DEFINER in Phase 4; for now the column is writable but the edge function controls scoring.
- quiz_responses: grant SELECT, INSERT, UPDATE to authenticated. is_correct validated server-side.
- All have user_id DEFAULT auth.uid().

3. Indexes
- quizzes(user_id), quiz_questions(quiz_id), quiz_attempts(quiz_id), quiz_attempts(user_id), quiz_responses(attempt_id), quiz_responses(user_id)
*/

-- ── quizzes ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  quiz_type text NOT NULL DEFAULT 'mcq' CHECK (quiz_type IN ('mcq', 'flashcard', 'mock_test')),
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_count int NOT NULL DEFAULT 5,
  generation_settings jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON quizzes TO authenticated;

DROP POLICY IF EXISTS "select_own_quizzes" ON quizzes;
CREATE POLICY "select_own_quizzes"
  ON quizzes FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_quizzes" ON quizzes;
CREATE POLICY "insert_own_quizzes"
  ON quizzes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_quizzes" ON quizzes;
CREATE POLICY "update_own_quizzes"
  ON quizzes FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_quizzes" ON quizzes;
CREATE POLICY "delete_own_quizzes"
  ON quizzes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_quizzes_user_id ON quizzes(user_id);

-- ── quiz_questions ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  question_type text NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'flashcard')),
  question text NOT NULL,
  options jsonb,
  correct_answer text NOT NULL,
  explanation text,
  flashcard_front text,
  flashcard_back text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON quiz_questions TO authenticated;

DROP POLICY IF EXISTS "select_own_questions" ON quiz_questions;
CREATE POLICY "select_own_questions"
  ON quiz_questions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_questions" ON quiz_questions;
CREATE POLICY "insert_own_questions"
  ON quiz_questions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_questions" ON quiz_questions;
CREATE POLICY "update_own_questions"
  ON quiz_questions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_questions" ON quiz_questions;
CREATE POLICY "delete_own_questions"
  ON quiz_questions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_questions_quiz_id ON quiz_questions(quiz_id);

-- ── quiz_attempts ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  score int,
  total_questions int NOT NULL DEFAULT 0,
  correct_count int,
  time_spent_seconds int,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON quiz_attempts TO authenticated;

DROP POLICY IF EXISTS "select_own_attempts" ON quiz_attempts;
CREATE POLICY "select_own_attempts"
  ON quiz_attempts FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_attempts" ON quiz_attempts;
CREATE POLICY "insert_own_attempts"
  ON quiz_attempts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_attempts" ON quiz_attempts;
CREATE POLICY "update_own_attempts"
  ON quiz_attempts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_attempts_quiz_id ON quiz_attempts(quiz_id);
CREATE INDEX IF NOT EXISTS idx_attempts_user_id ON quiz_attempts(user_id);

-- ── quiz_responses ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  selected_answer text,
  is_correct boolean,
  time_spent_seconds int,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE quiz_responses ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON quiz_responses TO authenticated;

DROP POLICY IF EXISTS "select_own_responses" ON quiz_responses;
CREATE POLICY "select_own_responses"
  ON quiz_responses FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_responses" ON quiz_responses;
CREATE POLICY "insert_own_responses"
  ON quiz_responses FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_responses" ON quiz_responses;
CREATE POLICY "update_own_responses"
  ON quiz_responses FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_responses_attempt_id ON quiz_responses(attempt_id);
CREATE INDEX IF NOT EXISTS idx_responses_user_id ON quiz_responses(user_id);
