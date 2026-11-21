import { Settings, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { SkeletonCard } from '@/components/ui/Skeleton';
import ProfileSection from './sections/ProfileSection';
import AppearanceSection from './sections/AppearanceSection';

const SECTION_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.3, ease: 'easeOut' } }),
};

function Divider() {
  return <hr className="border-slate-200 dark:border-navy-800" />;
}

export default function SettingsPage() {
  const { loading, profile } = useAuth();

  if (loading && !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="h-9 w-40 skeleton rounded-lg" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  // Bug 6 fix: profile failed to load (auth error or missing row) — show a
  // non-crashing fallback instead of silently rendering empty inputs.
  if (!loading && !profile) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card p-6 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Could not load your profile
            </p>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Refresh the page or sign out and back in to try again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Page heading */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <Settings className="h-6 w-6 text-violet-500" />
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile and application preferences.
        </p>
      </motion.div>

      {/* Profile Management */}
      <motion.div
        custom={0}
        initial="hidden"
        animate="visible"
        variants={SECTION_VARIANTS}
        className="card p-6"
      >
        <ProfileSection />
      </motion.div>

      <Divider />

      {/* Appearance */}
      <motion.div
        custom={1}
        initial="hidden"
        animate="visible"
        variants={SECTION_VARIANTS}
        className="card p-6"
      >
        <AppearanceSection />
      </motion.div>

      {/* Placeholder for upcoming sections */}
      <motion.div
        custom={2}
        initial="hidden"
        animate="visible"
        variants={SECTION_VARIANTS}
        className="card p-6 opacity-50 cursor-not-allowed select-none"
        aria-hidden="true"
      >
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Password &amp; Security — coming in Phase 5B.3
        </p>
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
          Change your password with current-password verification.
        </p>
      </motion.div>

      <motion.div
        custom={3}
        initial="hidden"
        animate="visible"
        variants={SECTION_VARIANTS}
        className="card p-6 opacity-50 cursor-not-allowed select-none"
        aria-hidden="true"
      >
        <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
          Danger Zone — coming in Phase 5B.4
        </p>
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
          Permanently delete your account and all associated data.
        </p>
      </motion.div>
    </div>
  );
}
