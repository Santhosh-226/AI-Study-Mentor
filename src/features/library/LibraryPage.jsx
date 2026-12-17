import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, UploadCloud, Trash2, Loader2, AlertCircle,
  CheckCircle2, Clock, Sparkles, ChevronDown, ChevronUp, X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/shared/EmptyState';
import Badge from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import {
  uploadDocument, extractPdfText, processDocument,
  fetchDocuments, deleteDocument, updateDocumentStatus,
  subscribeToDocumentUpdates,
} from '@/services/documents';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ACCEPTED_TYPE = 'application/pdf';

export default function LibraryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const loadDocuments = useCallback(async () => {
    try {
      const docs = await fetchDocuments();
      setDocuments(docs);
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDocuments();
    const unsubscribe = subscribeToDocumentUpdates(() => loadDocuments());
    return unsubscribe;
  }, [loadDocuments]);

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    if (file.type !== ACCEPTED_TYPE) {
      toast({ title: 'Invalid file', message: 'Only PDF files are supported.', tone: 'error' });
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast({ title: 'File too large', message: 'Maximum file size is 20 MB.', tone: 'error' });
      return;
    }

    setUploading(true);
    setUploadProgress('Uploading file...');

    try {
      const doc = await uploadDocument(file);
      setDocuments((prev) => [doc, ...prev]);

      setUploadProgress('Extracting text from PDF...');
      const { pages, numPages } = await extractPdfText(file, (current, total) => {
        setUploadProgress(`Extracting text... page ${current}/${total}`);
      });

      if (pages.length === 0 || pages.every((p) => !p.text.trim())) {
        await updateDocumentStatus(doc.id, 'failed');
        toast({ title: 'No text found', message: 'This PDF appears to contain only scanned images with no extractable text.', tone: 'warning' });
        return;
      }

      setUploadProgress('AI is analyzing your document...');
      await processDocument(doc.id, pages, numPages);

      toast({ title: 'Document ready', message: `"${doc.title}" has been processed and is ready for chat.`, tone: 'success' });
    } catch (err) {
      toast({ title: 'Upload failed', message: err.message, tone: 'error' });
    } finally {
      setUploading(false);
      setUploadProgress('');
      loadDocuments();
    }
  }, [toast, loadDocuments]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  }, [handleFile]);

  const handleDelete = useCallback(async (doc) => {
    if (!confirm(`Delete "${doc.title}"? This will also remove its text chunks and chat references.`)) return;
    try {
      await deleteDocument(doc.id, doc.file_path);
      toast({ title: 'Deleted', message: `"${doc.title}" has been removed.`, tone: 'success' });
      loadDocuments();
    } catch (err) {
      toast({ title: 'Delete failed', message: err.message, tone: 'error' });
      loadDocuments();
    }
  }, [toast, loadDocuments]);

  const fileInputRef = useRef(null);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Document Library</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Upload PDFs, extract text, and chat with your materials.</p>
      </div>

      {/* Upload zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
          dragActive
            ? 'border-[var(--accent)] bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]'
           : 'border-slate-300 dark:border-navy-700 hover:border-[var(--accent)]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{uploadProgress}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]">
              <UploadCloud className="h-7 w-7 text-[var(--accent)]" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Drop a PDF here or click to browse</p>
            <p className="text-xs text-slate-400">PDF only, up to 20 MB</p>
          </div>
        )}
      </div>

      {/* Document list */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : documents.length === 0 && !uploading ? (
        <div className="card">
          <EmptyState
            icon={FileText}
            title="No documents yet"
            message="Upload a PDF to start chatting with your study materials."
          />
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {documents.map((doc, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                className="card overflow-hidden"
              >
                <div className="flex items-start gap-4 p-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]">
                    <FileText className="h-6 w-6 text-[var(--accent)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-slate-900 dark:text-white truncate">{doc.title}</h3>
                      <StatusBadge status={doc.status} />
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                      <span>{formatFileSize(doc.file_size)}</span>
                      {doc.page_count && <span>{doc.page_count} pages</span>}
                      <span>{formatDate(doc.created_at)}</span>
                    </div>
                    {doc.processing_error && doc.status === 'failed' && (
                      <div className="mt-2 flex items-start gap-1.5 text-sm text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{doc.processing_error}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {doc.status === 'ready' && (
                      <>
                        <Link to="/app/tutor" className="btn-secondary-sm">
                          <Sparkles className="h-3.5 w-3.5" /> Chat
                        </Link>
                        {doc.summary && (
                          <button
                            onClick={() => setExpandedId(expandedId === doc.id ? null : doc.id)}
                            className="btn-ghost-sm"
                            aria-label="Toggle summary"
                          >
                            {expandedId === doc.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        )}
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(doc)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20 dark:hover:text-rose-400 transition-colors"
                      aria-label="Delete document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {expandedId === doc.id && doc.status === 'ready' && (doc.summary || doc.key_points) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-slate-100 dark:border-navy-800 p-5"
                  >
                    {doc.summary && (
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Summary</h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{doc.summary}</p>
                      </div>
                    )}
                    {doc.key_points && Array.isArray(doc.key_points) && doc.key_points.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Key Points</h4>
                        <ul className="space-y-1.5">
                          {doc.key_points.map((point, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </motion.div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    pending: { tone: 'default', icon: Clock, label: 'Pending' },
    processing: { tone: 'default', icon: Loader2, label: 'Processing' },
    ready: { tone: 'success', icon: CheckCircle2, label: 'Ready' },
    failed: { tone: 'error', icon: AlertCircle, label: 'Failed' },
  };
  const { tone, icon: Icon, label } = config[status] || config.pending;
  return (
    <Badge tone={tone} className="inline-flex items-center gap-1">
      <Icon className={`h-3 w-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
      {label}
    </Badge>
  );
}

function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
