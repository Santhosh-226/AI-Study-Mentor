
import { cn } from '@/lib/cn';

export default function Logo({ className, showText = true, compact = false }) {
  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <img
        src="/logo.png"
        alt="AI Study Mentor"
        className="h-10 w-10 shrink-0 rounded-xl object-contain"
      />

      {showText && (
        <span
          className={cn(
            'font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap',
            compact ? 'text-base' : 'text-lg'
          )}
        >
          AI Study Mentor
        </span>
      )}
    </div>
  );
}
