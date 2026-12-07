/*
# Add flashcard_decks, flashcards, quiz constraints, and documents Realtime publication

1. New Tables
- `flashcard_decks` — flashcard decks owned by a user.
- `flashcards` — individual cards within a deck, owned by a user.

2. Missing Constraints & Indexes
- `quiz_responses`: UNIQUE (attempt_id, question_id) required by quiz-session upsert.
- `quiz_attempts`: partial unique index on (user_id, quiz_id) WHERE status = 'in_progress'.

3. Realtime
- Add `public.documents` to `supabase_realtime` publication (idempotent).
*/

-- ── flashcard_decks ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.flashcard_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subject_id uuid CONSTRAINT flashcard_decks_subject_id_fkey REFERENCES public.subjects(id) ON DELETE SET NULL,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  topic text,
  source text NOT NULL DEFAULT 'topic',
  card_count int NOT NULL DEFAULT 0,
  generation_settings jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.flashcard_decks TO authenticated;

DROP POLICY IF EXISTS "select_own_flashcard_decks" ON public.flashcard_decks;
CREATE POLICY "select_own_flashcard_decks"
  ON public.flashcard_decks FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_flashcard_decks" ON public.flashcard_decks;
CREATE POLICY "insert_own_flashcard_decks"
  ON public.flashcard_decks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_flashcard_decks" ON public.flashcard_decks;
CREATE POLICY "update_own_flashcard_decks"
  ON public.flashcard_decks FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_flashcard_decks" ON public.flashcard_decks;
CREATE POLICY "delete_own_flashcard_decks"
  ON public.flashcard_decks FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_flashcard_decks_user_id ON public.flashcard_decks(user_id);

-- ── flashcards ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id uuid NOT NULL REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  position int NOT NULL DEFAULT 0,
  front text NOT NULL,
  back text NOT NULL,
  status text NOT NULL DEFAULT 'unseen' CHECK (status IN ('unseen', 'known', 'revision')),
  review_count int NOT NULL DEFAULT 0,
  last_reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.flashcards TO authenticated;

DROP POLICY IF EXISTS "select_own_flashcards" ON public.flashcards;
CREATE POLICY "select_own_flashcards"
  ON public.flashcards FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_flashcards" ON public.flashcards;
CREATE POLICY "insert_own_flashcards"
  ON public.flashcards FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_flashcards" ON public.flashcards;
CREATE POLICY "update_own_flashcards"
  ON public.flashcards FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_flashcards" ON public.flashcards;
CREATE POLICY "delete_own_flashcards"
  ON public.flashcards FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON public.flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_user_id ON public.flashcards(user_id);

-- ── quiz_responses unique constraint (for upsert) ────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_quiz_responses_attempt_question'
      AND conrelid = 'public.quiz_responses'::regclass
  ) THEN
    ALTER TABLE public.quiz_responses
      ADD CONSTRAINT uq_quiz_responses_attempt_question UNIQUE (attempt_id, question_id);
  END IF;
END $$;

-- ── quiz_attempts active attempt partial unique index ────────
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_attempts_active
  ON public.quiz_attempts(user_id, quiz_id)
  WHERE status = 'in_progress';

-- ── documents Realtime publication ───────────────────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'documents'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.documents;
  END IF;
END $$;
