import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/cn';

export default function Logo({ className, showText = true, compact = false }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-navy-600 shadow-md shadow-violet-600/20">
        <GraduationCap className="h-5 w-5 text-white" />
      </div>
      {showText && (
        <span className={cn('font-display font-bold tracking-tight text-slate-900 dark:text-white', compact ? 'text-base' : 'text-lg')}>
          AI Study Mentor
        </span>
      )}
    </div>
  );
}
