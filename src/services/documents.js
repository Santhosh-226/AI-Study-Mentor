import { supabase } from '@/lib/supabase';
import { createNotification } from '@/services/notifications';
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const BUCKET = 'documents';
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ALLOWED_MIME = 'application/pdf';

export async function uploadDocument(file) {
  if (!file) throw new Error('No file provided.');
  if (file.type !== ALLOWED_MIME) throw new Error('Only PDF files are supported.');
  if (file.size > MAX_FILE_SIZE) throw new Error('File is too large. Maximum size is 20 MB.');

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error('You must be signed in to upload documents.');

  const userId = userData.user.id;
  const docId = crypto.randomUUID();
  const filePath = `${userId}/${docId}.pdf`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, { contentType: ALLOWED_MIME });

  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  const { data: docRow, error: dbError } = await supabase
    .from('documents')
    .insert({
      id: docId,
      user_id: userId,
      title: file.name.replace(/\.pdf$/i, ''),
      file_path: filePath,
      file_size: file.size,
      mime_type: ALLOWED_MIME,
      status: 'pending',
    })
    .select()
    .single();

  if (dbError) {
    await supabase.storage.from(BUCKET).remove([filePath]);
    throw new Error(`Failed to create document record: ${dbError.message}`);
  }

  return docRow;
}

export async function extractPdfText(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const numPages = pdf.numPages;
  const pages = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const text = textContent.items.map((item) => item.str).join(' ');
    pages.push({ pageNumber: i, text: text.trim() });
    if (onProgress) onProgress(i, numPages);
  }

  return { numPages, pages };
}

export async function processDocument(docId, pages, numPages) {
  const { data, error } = await supabase.functions.invoke('process-document', {
    body: {
      documentId: docId,
      pages,
      numPages,
    },
  });

  if (error) {
    const message = typeof error === 'object' && error.context
      ? await error.context.text().then((t) => { try { return JSON.parse(t).error || t; } catch { return t; } }).catch(() => 'Document processing failed.')
      : error.message || 'Document processing failed.';
    createNotification({
      title: 'Document processing failed',
      message: message.slice(0, 140),
      type: 'document',
      relatedRoute: '/app/library',
      dedupKey: `doc_failed:${docId}`,
    }).catch(() => {});
    throw new Error(message);
  }
  createNotification({
    title: 'Document ready',
    message: 'Your PDF has been processed and is ready for AI tutoring and quizzes.',
    type: 'document',
    relatedRoute: '/app/library',
    dedupKey: `doc_ready:${docId}`,
  }).catch(() => {});
  return data;
}

export async function fetchDocuments() {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to load documents: ${error.message}`);
  return data;
}

export async function deleteDocument(docId, filePath) {
  let storageDeleted = false;
  let storageError = null;
  let dbDeleted = false;
  let dbError = null;

  // Delete from database first (cascades to document_chunks, sets chat_sessions.document_id to null)
  const { error } = await supabase.from('documents').delete().eq('id', docId);
  if (error) {
    dbError = error.message;
  } else {
    dbDeleted = true;
  }

  // Delete from Storage (best-effort after DB deletion succeeds)
  if (dbDeleted && filePath) {
    const { error: sError } = await supabase.storage.from(BUCKET).remove([filePath]);
    if (sError) {
      storageError = sError.message;
    } else {
      storageDeleted = true;
    }
  }

  // Report results
  if (!dbDeleted) {
    throw new Error(`Failed to delete document: ${dbError}`);
  }
  if (dbDeleted && !storageDeleted && storageError) {
    // DB deleted but storage file remains — report partial failure
    throw new Error(`Document removed, but the storage file could not be deleted: ${storageError}. The document is no longer accessible.`);
  }

  return { dbDeleted, storageDeleted };
}

export async function updateDocumentStatus(docId, status) {
  const { data, error } = await supabase
    .from('documents')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', docId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update status: ${error.message}`);
  return data;
}

export function subscribeToDocumentUpdates(callback) {
  const channel = supabase
    .channel('documents-changes')
    .on('postgres_changes', { event: '*', table: 'documents' }, callback)
    .subscribe();

  return () => supabase.removeChannel(channel);
}
