import EmptyState from '@/components/shared/EmptyState';
import { BarChart3 } from 'lucide-react';

export default function ProgressPage() {
  return (
    <div className="max-w-5xl mx-auto">
      <EmptyState
        icon={BarChart3}
        title="Progress & Analytics"
        message="See quiz trends, weak topics, and study activity from your real records. This module will be implemented in Phase 5."
      />
    </div>
  );
}
