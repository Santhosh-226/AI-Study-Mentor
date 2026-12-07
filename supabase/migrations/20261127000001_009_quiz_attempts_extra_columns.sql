/*
# Add missing columns to quiz_attempts required by the quiz-session Edge Function

The quiz-session Edge Function references `status`, `timed_out`, `time_limit_seconds`,
and `mode` columns that were not present in the original migration.

This migration adds them safely using IF NOT EXISTS / conditional logic so it is
idempotent if columns already exist.
*/

-- Add status column (in_progress | completed)
ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'in_progress'
  CHECK (status IN ('in_progress', 'completed'));

-- Add mode column (practice | exam)
ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'practice'
  CHECK (mode IN ('practice', 'exam'));

-- Add time_limit_seconds (null = no limit, positive integer = exam duration)
ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS time_limit_seconds int;

-- Add timed_out flag (true when the exam timer expired before manual submit)
ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS timed_out boolean NOT NULL DEFAULT false;

-- metadata: stores shuffled question order and option permutations per attempt
ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS metadata jsonb;

-- Backfill: Ensure existing completed attempts with completed_at set are marked 'completed'
UPDATE quiz_attempts
SET status = 'completed'
WHERE completed_at IS NOT NULL;

-- Index to quickly find in-progress attempts for a user+quiz combination
CREATE INDEX IF NOT EXISTS idx_attempts_quiz_status
  ON quiz_attempts(user_id, quiz_id, status);
