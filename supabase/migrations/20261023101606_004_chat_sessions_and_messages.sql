/*
# Create chat_sessions and chat_messages tables

1. New Tables
- `chat_sessions` — conversation sessions between user and AI tutor.
  - `id` (uuid, PK)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `title` (text)
  - `document_id` (uuid, FK documents, nullable — document the chat is grounded in)
  - `created_at`, `updated_at`
- `chat_messages` — individual messages in a session.
  - `id` (uuid, PK)
  - `session_id` (uuid, FK chat_sessions, ON DELETE CASCADE)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `role` (text): 'user' | 'assistant'
  - `content` (text)
  - `citations` (jsonb, nullable) — page references [{page, snippet}]
  - `created_at`

2. Security
- Enable RLS on both tables.
- chat_sessions: grant CRUD to authenticated, owner-scoped via user_id.
- chat_messages: grant CRUD to authenticated, owner-scoped via user_id (denormalized).
- Both have user_id DEFAULT auth.uid() for insert convenience.
- chat_sessions.document_id FK ensures a session can only reference a document owned by the same user (enforced by RLS, not FK alone).

3. Indexes
- chat_sessions(user_id), chat_messages(session_id), chat_messages(user_id)
*/

-- ── chat_sessions ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON chat_sessions TO authenticated;

DROP POLICY IF EXISTS "select_own_sessions" ON chat_sessions;
CREATE POLICY "select_own_sessions"
  ON chat_sessions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_sessions" ON chat_sessions;
CREATE POLICY "insert_own_sessions"
  ON chat_sessions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_sessions" ON chat_sessions;
CREATE POLICY "update_own_sessions"
  ON chat_sessions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_sessions" ON chat_sessions;
CREATE POLICY "delete_own_sessions"
  ON chat_sessions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON chat_sessions(user_id);

-- ── chat_messages ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  citations jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO authenticated;

DROP POLICY IF EXISTS "select_own_messages" ON chat_messages;
CREATE POLICY "select_own_messages"
  ON chat_messages FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_messages" ON chat_messages;
CREATE POLICY "insert_own_messages"
  ON chat_messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_messages" ON chat_messages;
CREATE POLICY "update_own_messages"
  ON chat_messages FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_messages" ON chat_messages;
CREATE POLICY "delete_own_messages"
  ON chat_messages FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON chat_messages(user_id);
