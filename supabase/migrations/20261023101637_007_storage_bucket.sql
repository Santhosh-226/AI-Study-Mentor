/*
# Create private storage bucket and policies for document uploads

1. Storage
- Create a private bucket `documents` for user PDF uploads.
- Files are stored under user-specific paths: `{user_id}/{document_id}.pdf`

2. Storage Policies (RLS on storage.objects)
- SELECT: users can read only their own files (path starts with their user_id).
- INSERT: users can upload only to their own folder.
- UPDATE: users can update only their own files.
- DELETE: users can delete only their own files.
- All policies scope to authenticated role using (storage.foldername(name))[1] = auth.uid()::text.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- SELECT: read own files
DROP POLICY IF EXISTS "read_own_documents" ON storage.objects;
CREATE POLICY "read_own_documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- INSERT: upload to own folder
DROP POLICY IF EXISTS "upload_own_documents" ON storage.objects;
CREATE POLICY "upload_own_documents"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- UPDATE: update own files
DROP POLICY IF EXISTS "update_own_documents" ON storage.objects;
CREATE POLICY "update_own_documents"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE: delete own files
DROP POLICY IF EXISTS "delete_own_documents" ON storage.objects;
CREATE POLICY "delete_own_documents"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
