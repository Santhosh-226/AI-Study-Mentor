
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  ClipboardList,
  FileText,
  Layers,
  Flame,
  ShieldCheck,
  Info,
  Check,
  CheckCheck,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
  subscribeToNotifications,
  syncStudyNotifications,
} from '@/services/notifications';
import { cn } from '@/lib/cn';

const TYPE_META = {
  task: {
    icon: CalendarDays,
    color: 'bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent-muted)] dark:text-[var(--accent)]',
  },
  quiz: {
    icon: ClipboardList,
    color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
  },
  document: {
    icon: FileText,
    color: 'bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent-muted)] dark:text-[var(--accent)]',
  },
  flashcard: {
    icon: Layers,
    color: 'bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent-muted)] dark:text-[var(--accent)]',
  },
  streak: {
    icon: Flame,
    color: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  },
  security: {
    icon: ShieldCheck,
    color: 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
  },
  info: {
    icon: Info,
    color: 'bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300',
  },
};

function formatRelativeTime(iso) {
  if (!iso) return '';

  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(iso)) / 1000)
  );

  if (diffSec < 60) return 'Just now';

  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;

  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const containerRef = useRef(null);
  const syncedUserRef = useRef(null);

  const load = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const rows = await fetchNotifications(30);
      setNotifications(rows);
    } catch (err) {
      setError(err?.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user?.id || syncedUserRef.current === user.id) return;

    syncedUserRef.current = user.id;
    syncStudyNotifications(user.id);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return undefined;

    return subscribeToNotifications(user.id, {
      onInsert: (row) => {
        setNotifications((prev) => {
          if (prev.some((n) => n.id === row.id)) return prev;
          return [row, ...prev].slice(0, 30);
        });
      },
      onUpdate: (row) => {
        setNotifications((prev) =>
          prev.map((n) => (n.id === row.id ? row : n))
        );
      },
      onDelete: (oldRow) => {
        setNotifications((prev) =>
          prev.filter((n) => n.id !== oldRow.id)
        );
      },
    });
  }, [user?.id]);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (e, id) => {
    e.stopPropagation();

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );

    try {
      await markNotificationRead(id);
    } catch {
      load();
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();

    setNotifications((prev) => prev.filter((n) => n.id !== id));

    try {
      await deleteNotification(id);
    } catch {
      load();
    }
  };

  const handleMarkAllRead = async () => {
    if (busy || unreadCount === 0) return;

    setBusy(true);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, is_read: true }))
    );

    try {
      await markAllNotificationsRead();
    } catch {
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleClearAll = async () => {
    if (busy || notifications.length === 0) return;

    setBusy(true);
    setNotifications([]);

    try {
      await clearAllNotifications();
    } catch {
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleItemClick = async (item) => {
    if (!item.is_read) {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, is_read: true } : n
        )
      );

      markNotificationRead(item.id).catch(() => {});
    }

    setOpen(false);

    if (item.related_route) {
      navigate(item.related_route);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#A8B4C7] dark:hover:bg-[#26354B] dark:hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />

        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full px-1 text-[10px] font-bold shadow-sm"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-foreground)',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed right-3 left-3 sm:left-auto sm:right-0 sm:absolute mt-2 sm:w-96 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] shadow-card dark:shadow-card-dark z-50 overflow-hidden"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-[#334155] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                Notifications
              </h2>

              {unreadCount > 0 && (
                <span className="rounded-full bg-[var(--accent-light)] dark:bg-[var(--accent-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-light)] dark:hover:bg-[var(--accent-muted)] disabled:opacity-50 transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all
                </button>
              )}

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-[#A8B4C7] dark:hover:bg-rose-900/20 dark:hover:text-rose-400 disabled:opacity-50 transition-colors"
                  title="Clear all notifications"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-[#334155]">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500 dark:text-[#A8B4C7]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                Loading notifications…
              </div>
            ) : error ? (
              <div className="flex flex-col items-center gap-2 p-6 text-center">
                <AlertCircle className="h-6 w-6 text-rose-500" />
                <p className="text-xs text-slate-600 dark:text-[#A8B4C7]">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={load}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#334155] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#F8FAFC] hover:bg-slate-50 dark:hover:bg-[#26354B]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 px-4 text-center">
                <Bell className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-medium text-slate-700 dark:text-[#F8FAFC]">
                  You&apos;re all caught up
                </p>
                <p className="text-xs text-slate-500 dark:text-[#A8B4C7]">
                  Study reminders, quiz results, and document updates will appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const meta = TYPE_META[item.type] || TYPE_META.info;
                const Icon = meta.icon;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleItemClick(item);
                      }
                    }}
                    className={cn(
                      'group flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer',
                      item.is_read
                        ? 'hover:bg-slate-50 dark:hover:bg-[#26354B]/60'
                        : 'bg-[var(--accent-light)] hover:bg-[var(--accent-light)] dark:bg-[var(--accent-muted)] dark:hover:bg-[var(--accent-muted)]'
                    )}
                  >
                    <div
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        meta.color
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {!item.is_read && (
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: 'var(--accent)' }}
                          />
                        )}

                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-[#F8FAFC]">
                          {item.title}
                        </p>
                      </div>

                      <p className="mt-0.5 text-xs text-slate-600 dark:text-[#A8B4C7] line-clamp-2">
                        {item.message}
                      </p>

                      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                        {formatRelativeTime(item.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {!item.is_read && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkRead(e, item.id)}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-[var(--accent)] dark:hover:bg-[#26354B]"
                          aria-label="Mark as read"
                          title="Mark as read"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, item.id)}
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20"
                        aria-label="Delete notification"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
