import EmptyState from '@/components/shared/EmptyState';
import { Settings } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <EmptyState
        icon={Settings}
        title="Settings"
        message="Edit your profile and preferences. This module will be implemented in Phase 5."
      />
    </div>
  );
}
