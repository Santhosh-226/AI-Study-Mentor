import { cn } from '@/lib/cn';

const tones = {
  default: 'bg-slate-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  navy: 'bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-200',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  error: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

export default function Badge({ tone = 'default', className, children }) {
  return (
    <span className={cn('badge', tones[tone] ?? tones.default, className)}>
      {children}
    </span>
  );
}
