/*
# Create documents and document_chunks tables

1. New Tables
- `documents` — uploaded PDF metadata, owned by a user.
  - `id` (uuid, PK)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `title` (text)
  - `file_path` (text) — storage path in private bucket
  - `file_size` (bigint) — bytes
  - `mime_type` (text, default 'application/pdf')
  - `page_count` (int, nullable)
  - `status` (text, default 'pending': pending|processing|ready|failed)
  - `processing_error` (text, nullable)
  - `summary` (text, nullable) — AI-generated summary
  - `key_points` (jsonb, nullable) — AI-generated key points array
  - `created_at`, `updated_at`
- `document_chunks` — extracted text chunks for retrieval.
  - `id` (uuid, PK)
  - `document_id` (uuid, FK documents, ON DELETE CASCADE)
  - `user_id` (uuid, FK auth.users, NOT NULL, DEFAULT auth.uid())
  - `chunk_index` (int)
  - `content` (text) — chunk text
  - `page_number` (int, nullable) — page citation if available
  - `token_count` (int, nullable)
  - `embedding` (jsonb, nullable) — future vector storage
  - `created_at`

2. Security
- Enable RLS on both tables.
- documents: grant CRUD to authenticated, owner-scoped via user_id.
- document_chunks: grant CRUD to authenticated, owner-scoped via user_id (denormalized for direct ownership checks).
- Both have user_id DEFAULT auth.uid() for insert convenience.

3. Indexes
- documents(user_id), document_chunks(document_id), document_chunks(user_id)
*/

-- ── documents ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_path text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  mime_type text NOT NULL DEFAULT 'application/pdf',
  page_count int,
  status text NOT NULL DEFAULT 'pending',
  processing_error text,
  summary text,
  key_points jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO authenticated;

DROP POLICY IF EXISTS "select_own_documents" ON documents;
CREATE POLICY "select_own_documents"
  ON documents FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_documents" ON documents;
CREATE POLICY "insert_own_documents"
  ON documents FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_documents" ON documents;
CREATE POLICY "update_own_documents"
  ON documents FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_documents" ON documents;
CREATE POLICY "delete_own_documents"
  ON documents FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);

-- ── document_chunks ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  chunk_index int NOT NULL,
  content text NOT NULL,
  page_number int,
  token_count int,
  embedding jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON document_chunks TO authenticated;

DROP POLICY IF EXISTS "select_own_chunks" ON document_chunks;
CREATE POLICY "select_own_chunks"
  ON document_chunks FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_chunks" ON document_chunks;
CREATE POLICY "insert_own_chunks"
  ON document_chunks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_chunks" ON document_chunks;
CREATE POLICY "update_own_chunks"
  ON document_chunks FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_chunks" ON document_chunks;
CREATE POLICY "delete_own_chunks"
  ON document_chunks FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_chunks_document_id ON document_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_chunks_user_id ON document_chunks(user_id);
