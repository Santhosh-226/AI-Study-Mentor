import { AlertCircle } from 'lucide-react';

export default function ErrorBanner({ message }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-800 dark:bg-rose-900/20">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
      <p className="text-sm text-rose-700 dark:text-rose-300">{message}</p>
    </div>
  );
}
