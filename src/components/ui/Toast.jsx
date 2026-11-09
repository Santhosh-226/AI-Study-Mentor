import { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';
import { cn } from '@/lib/cn';

const ToastContext = createContext(null);

let idCounter = 0;

const tones = {
  success: { icon: CheckCircle2, className: 'text-emerald-500' },
  error: { icon: XCircle, className: 'text-rose-500' },
  warning: { icon: AlertCircle, className: 'text-amber-500' },
  info: { icon: Info, className: 'text-violet-500' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(({ title, message, tone = 'info', duration = 4000 }) => {
    const id = ++idCounter;
    setToasts((prev) => [...prev, { id, title, message, tone }]);
    if (duration > 0) {
      setTimeout(() => remove(id), duration);
    }
    return id;
  }, [remove]);

  const value = { toast, remove };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-96 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => {
            const { icon: Icon, className: iconClass } = tones[t.tone] ?? tones.info;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, x: 40, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-auto card p-4 flex items-start gap-3"
              >
                <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', iconClass)} />
                <div className="flex-1 min-w-0">
                  {t.title && <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</p>}
                  {t.message && <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{t.message}</p>}
                </div>
                <button
                  onClick={() => remove(t.id)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
