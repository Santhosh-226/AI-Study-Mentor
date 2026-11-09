import { cn } from '@/lib/cn';

export function Skeleton({ className }) {
  return <div className={cn('skeleton h-4 w-full', className)} />;
}

export function SkeletonCard({ className }) {
  return (
    <div className={cn('card p-6 space-y-4', className)}>
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <div className="flex gap-3 pt-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  );
}
