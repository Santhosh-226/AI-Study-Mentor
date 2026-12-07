import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/cn';

export default function Logo({ className, showText = true, compact = false }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className="relative flex h-9 w-9 items-center justify-center rounded-xl shadow-md shadow-accent/25"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-active))' }}
      >
        <GraduationCap className="h-5 w-5" style={{ color: 'var(--accent-foreground)' }} />
      </div>
      {showText && (
        <span className={cn('font-display font-bold tracking-tight text-slate-900 dark:text-white', compact ? 'text-base' : 'text-lg')}>
          AI Study Mentor
        </span>
      )}
    </div>
  );
}
