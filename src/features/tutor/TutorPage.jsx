
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Plus, Send, Loader2, Trash2, FileText,
  AlertCircle, ChevronDown, BookOpen, Edit3, Check, X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/shared/EmptyState';
import { useToast } from '@/components/ui/Toast';
import {
  fetchSessions, createSession, deleteSession, renameSession,
  fetchMessages, askTutor, fetchReadyDocuments, updateSessionDocument,
} from '@/services/chat';

export default function TutorPage() {
  const { toast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [documents, setDocuments] = useState([]);
  const [showDocSelect, setShowDocSelect] = useState(false);
  const [editingTitle, setEditingTitle] = useState(null);
  const [titleValue, setTitleValue] = useState('');
  const messagesEndRef = useRef(null);

  // Load sessions
  const loadSessions = useCallback(async () => {
    try {
      const data = await fetchSessions();
      setSessions(data);
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    } finally {
      setLoadingSessions(false);
    }
  }, [toast]);

  // Load ready documents for selection
  const loadDocuments = useCallback(async () => {
    try {
      const data = await fetchReadyDocuments();
      setDocuments(data);
    } catch {
      // Documents are optional
    }
  }, []);

  useEffect(() => {
    loadSessions();
    loadDocuments();
  }, [loadSessions, loadDocuments]);

  // Load messages when active session changes
  const loadMessages = useCallback(async (sessionId) => {
    setLoadingMessages(true);
    try {
      const data = await fetchMessages(sessionId);
      setMessages(data);
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    } finally {
      setLoadingMessages(false);
    }
  }, [toast]);

  useEffect(() => {
    if (activeSession) {
      loadMessages(activeSession.id);
    } else {
      setMessages([]);
    }
  }, [activeSession, loadMessages]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleNewSession = useCallback(async (documentId = null) => {
    try {
      const session = await createSession('New conversation', documentId);
      setSessions((prev) => [session, ...prev]);
      setActiveSession(session);
      setShowDocSelect(false);
      loadSessions();
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    }
  }, [toast, loadSessions]);

  const handleDeleteSession = useCallback(async (sessionId) => {
    if (!confirm('Delete this conversation? All messages will be lost.')) return;

    try {
      await deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));

      if (activeSession?.id === sessionId) {
        setActiveSession(null);
        setMessages([]);
      }

      toast({ title: 'Deleted', message: 'Conversation removed.', tone: 'success' });
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    }
  }, [activeSession, toast]);

  const handleRename = useCallback(async (sessionId) => {
    if (!titleValue.trim()) {
      setEditingTitle(null);
      return;
    }

    try {
      await renameSession(sessionId, titleValue.trim());

      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, title: titleValue.trim() } : s
        )
      );

      if (activeSession?.id === sessionId) {
        setActiveSession((prev) => ({
          ...prev,
          title: titleValue.trim(),
        }));
      }
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    }

    setEditingTitle(null);
  }, [activeSession, titleValue, toast]);

  const handleSelectDocument = useCallback(async (documentId) => {
    if (!activeSession) {
      await handleNewSession(documentId);
      return;
    }

    try {
      await updateSessionDocument(activeSession.id, documentId);

      setActiveSession((prev) => ({
        ...prev,
        document_id: documentId,
      }));

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, document_id: documentId }
            : s
        )
      );

      setShowDocSelect(false);
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    }
  }, [activeSession, handleNewSession, toast]);

  const handleSend = useCallback(async () => {
    const question = input.trim();

    if (!question || sending || !activeSession) return;

    setInput('');
    setSending(true);
    setError('');

    const tempId = `temp-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        role: 'user',
        content: question,
        created_at: new Date().toISOString(),
      },
    ]);

    try {
      await askTutor(activeSession.id, activeSession.document_id, question);
      await loadMessages(activeSession.id);
    } catch (err) {
      setError(err.message || 'The tutor is unavailable. Please try again.');
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(question);
    } finally {
      setSending(false);
    }
  }, [input, sending, activeSession, loadMessages]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeDoc = documents.find(
    (d) => d.id === activeSession?.document_id
  );

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">

      {/* Session list */}
      <div className="hidden md:flex flex-col w-72 shrink-0">
        <div className="card flex-1 flex flex-col overflow-hidden">

          <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-navy-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Conversations
            </h2>

            <button
              onClick={() => handleNewSession()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-light)] text-[var(--accent)] hover:bg-[var(--accent-muted)] dark:bg-[var(--accent-muted)] transition-colors"
              aria-label="New conversation"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loadingSessions ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              </div>
            ) : sessions.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-slate-400">
                No conversations yet
              </p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  onClick={() => setActiveSession(session)}
                  className={`group flex items-center gap-2 rounded-lg px-3 py-2.5 cursor-pointer transition-colors ${
                    activeSession?.id === session.id
                      ? 'bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]'
                      : 'hover:bg-slate-100 dark:hover:bg-navy-800'
                  }`}
                >
                  <MessageSquare
                    className={`h-4 w-4 shrink-0 ${
                      activeSession?.id === session.id
                        ? 'text-[var(--accent)]'
                        : 'text-slate-400'
                    }`}
                  />

                  {editingTitle === session.id ? (
                    <input
                      autoFocus
                      value={titleValue}
                      onChange={(e) => setTitleValue(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === 'Enter' && handleRename(session.id)
                      }
                      onBlur={() => handleRename(session.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 bg-transparent text-sm outline-none border-b border-[var(--accent)] text-slate-900 dark:text-white"
                    />
                  ) : (
                    <span
                      className={`flex-1 text-sm truncate ${
                        activeSession?.id === session.id
                          ? 'text-[var(--accent)] font-medium'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingTitle(session.id);
                        setTitleValue(session.title);
                      }}
                    >
                      {session.title}
                    </span>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingTitle(session.id);
                      setTitleValue(session.title);
                    }}
                    className="hidden group-hover:inline-flex h-6 w-6 items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label="Rename"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSession(session.id);
                    }}
                    className="hidden group-hover:inline-flex h-6 w-6 items-center justify-center text-slate-400 hover:text-rose-500"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="card flex-1 flex flex-col overflow-hidden">

          {!activeSession ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                icon={MessageSquare}
                title="Start a conversation"
                message="Ask questions about your uploaded documents or chat with the AI tutor for general help."
                action={
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleNewSession()}
                      className="btn-primary"
                    >
                      <Plus className="h-4 w-4" /> New chat
                    </button>

                    {documents.length === 0 && (
                      <Link to="/app/library" className="btn-secondary">
                        <FileText className="h-4 w-4" /> Upload a document
                      </Link>
                    )}
                  </div>
                }
              />
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-navy-800">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {activeSession.title}
                  </h2>
                </div>

                {/* Document selector */}
                <div className="relative shrink-0">
                  <button
                    onClick={() => setShowDocSelect(!showDocSelect)}
                    className="flex items-center gap-2 rounded-lg bg-slate-100 dark:bg-navy-800 px-3 py-1.5 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-navy-700 transition-colors"
                  >
                    {activeDoc ? (
                      <>
                        <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span className="max-w-[140px] truncate">
                          {activeDoc.title}
                        </span>
                      </>
                    ) : (
                      <>
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>No document</span>
                      </>
                    )}

                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {showDocSelect && (
                    <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-lg dark:shadow-card-dark py-1.5 z-50">

                      <button
                        onClick={() => handleSelectDocument(null)}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                      >
                        <BookOpen className="h-4 w-4" />
                        No document (general chat)
                      </button>

                      {documents.length > 0 && (
                        <div className="my-1 border-t border-slate-100 dark:border-navy-800" />
                      )}

                      {documents.map((doc) => (
                        <button
                          key={doc.id}
                          onClick={() => handleSelectDocument(doc.id)}
                          className={`flex w-full items-center gap-2.5 px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors ${
                            activeSession.document_id === doc.id
                              ? 'text-[var(--accent)] font-medium'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <FileText className="h-4 w-4 shrink-0" />
                          <span className="truncate">{doc.title}</span>

                          {activeSession.document_id === doc.id && (
                            <Check className="h-3.5 w-3.5 ml-auto shrink-0" />
                          )}
                        </button>
                      ))}

                      <div className="my-1 border-t border-slate-100 dark:border-navy-800" />

                      <Link
                        to="/app/library"
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-navy-800"
                      >
                        <Plus className="h-4 w-4" />
                        Upload new document
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loadingMessages ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]">
                      <MessageSquare className="h-7 w-7 text-[var(--accent)]" />
                    </div>

                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Ask anything
                    </h3>

                    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                      {activeDoc
                        ? `Ask questions about "${activeDoc.title}" or any study topic.`
                        : 'Type a question below to start chatting with your AI tutor.'}
                    </p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {messages.map((msg) => (
                      <MessageBubble key={msg.id} message={msg} />
                    ))}
                  </AnimatePresence>
                )}

                {sending && (
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Tutor is thinking...</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Error banner */}
              {error && (
                <div className="mx-4 mb-2 flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-900/20 p-3 text-sm text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="flex-1">{error}</span>

                  <button
                    onClick={() => setError('')}
                    className="text-rose-400 hover:text-rose-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Input */}
              <div className="p-4 border-t border-slate-100 dark:border-navy-800">
                <div className="flex items-end gap-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your question..."
                    rows={1}
                    className="input flex-1 resize-none max-h-32"
                    disabled={sending}
                  />

                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || sending}
                    className="btn-primary shrink-0 h-11 w-11 flex items-center justify-center"
                    aria-label="Send message"
                  >
                    {sending
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const citations = message.citations;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`max-w-[95%] min-w-0 ${isUser ? 'order-2' : ''}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-7 ${
            isUser
              ? 'bg-[var(--accent)] text-[var(--accent-foreground)] whitespace-pre-wrap'
              : 'bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          {isUser ? (
            message.content
          ) : (
            <div className="markdown-content min-w-0 break-words">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-xl font-bold mt-3 mb-2 text-slate-900 dark:text-white">
                      {children}
                    </h1>
                  ),

                  h2: ({ children }) => (
                    <h2 className="text-lg font-bold mt-3 mb-2 text-slate-900 dark:text-white">
                      {children}
                    </h2>
                  ),

                  h3: ({ children }) => (
                    <h3 className="text-base font-semibold mt-3 mb-1 text-slate-900 dark:text-white">
                      {children}
                    </h3>
                  ),

                  p: ({ children }) => (
                    <p className="mb-3 last:mb-0">{children}</p>
                  ),

                  strong: ({ children }) => (
                    <strong className="font-bold text-slate-900 dark:text-white">
                      {children}
                    </strong>
                  ),

                  ul: ({ children }) => (
                    <ul className="list-disc pl-6 mb-3 space-y-1">
                      {children}
                    </ul>
                  ),

                  ol: ({ children }) => (
                    <ol className="list-decimal pl-6 mb-3 space-y-1">
                      {children}
                    </ol>
                  ),

                  li: ({ children }) => (
                    <li className="pl-1">{children}</li>
                  ),

                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-[var(--accent)] pl-4 my-3 text-slate-600 dark:text-slate-300">
                      {children}
                    </blockquote>
                  ),

                  table: ({ children }) => (
                    <div className="overflow-x-auto my-4 rounded-lg border border-slate-200 dark:border-navy-700">
                      <table className="w-full text-sm border-collapse">
                        {children}
                      </table>
                    </div>
                  ),

                  thead: ({ children }) => (
                    <thead className="bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]">
                      {children}
                    </thead>
                  ),

                  th: ({ children }) => (
                    <th className="px-3 py-2 text-left font-semibold border-b border-slate-200 dark:border-navy-700">
                      {children}
                    </th>
                  ),

                  td: ({ children }) => (
                    <td className="px-3 py-2 border-b border-slate-200 dark:border-navy-700">
                      {children}
                    </td>
                  ),

                  code: ({ children, className }) => {
                    const isBlock = Boolean(className);

                    return isBlock ? (
                      <code className="block font-mono text-xs leading-6 text-slate-100">
                        {children}
                      </code>
                    ) : (
                      <code className="rounded bg-[var(--accent-light)] dark:bg-[var(--accent-muted)] px-1.5 py-0.5 text-[var(--accent)] text-xs font-mono">
                        {children}
                      </code>
                    );
                  },

                  pre: ({ children }) => (
                    <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 my-3 text-slate-100">
                      {children}
                    </pre>
                  ),

                  hr: () => (
                    <hr className="my-4 border-slate-300 dark:border-navy-600" />
                  ),
                }}
              >
                {message.content || ''}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {citations && Array.isArray(citations) && citations.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {citations.map((c, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-light)] dark:bg-[var(--accent-muted)] px-2 py-1 text-xs font-medium text-[var(--accent)]"
              >
                <FileText className="h-3 w-3" />
                Page {c.page}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
