
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquare,
  FileText,
  CalendarDays,
  ClipboardList,
  ArrowRight,
  Clock,
  CheckCircle2,
  TrendingUp,
  Flame,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MotionCard } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';
import EmptyState from '@/components/shared/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { calculateStreak } from '@/features/progress/analyticsEngine';

export default function DashboardPage() {
  const { profile, user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const displayName =
    profile?.full_name || user?.email?.split('@')[0] || 'Student';

  const fetchStats = useCallback(async () => {
    if (!user?.id) {
      if (!authLoading) setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [attemptsRes, tasksRes, flashcardsRes, activitiesRes] =
        await Promise.all([
          supabase
            .from('quiz_attempts')
            .select('id, score, completed_at, created_at')
            .eq('user_id', user.id)
            .eq('status', 'completed'),

          supabase
            .from('study_tasks')
            .select('id, is_completed, completed_at')
            .eq('user_id', user.id)
            .eq('is_completed', true),

          supabase
            .from('flashcards')
            .select('id, last_reviewed_at')
            .eq('user_id', user.id)
            .not('last_reviewed_at', 'is', null),

          supabase
            .from('study_activity')
            .select('id, created_at')
            .eq('user_id', user.id),
        ]);

      if (attemptsRes.error) throw attemptsRes.error;
      if (tasksRes.error) throw tasksRes.error;
      if (flashcardsRes.error) throw flashcardsRes.error;
      if (activitiesRes.error) throw activitiesRes.error;

      const attempts = attemptsRes.data ?? [];
      const tasks = tasksRes.data ?? [];
      const flashcards = flashcardsRes.data ?? [];
      const activities = activitiesRes.data ?? [];

      const { currentStreak } = calculateStreak({
        attempts,
        tasks,
        flashcards,
        activities,
      });

      const validScores = attempts
        .map((a) =>
          typeof a.score === 'number' ? a.score : Number(a.score)
        )
        .filter((s) => Number.isFinite(s));

      const avgScore =
        validScores.length > 0
          ? Math.round(
              validScores.reduce((sum, s) => sum + s, 0) /
                validScores.length
            )
          : null;

      setStats({
        streak: currentStreak,
        tasksCompleted: tasks.length,
        quizzesTaken: attempts.length,
        avgScore: avgScore != null ? `${avgScore}%` : null,
      });
    } catch (err) {
      setError(err?.message || 'Could not load your study statistics.');
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [user?.id, authLoading]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const handleRefresh = () => fetchStats();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchStats();
      }
    };

    window.addEventListener('study-stats-updated', handleRefresh);
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('study-stats-updated', handleRefresh);
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchStats]);

  const quickActions = [
    {
      icon: MessageSquare,
      label: 'AI Tutor',
      to: '/app/tutor',
      description: 'Ask questions about your documents',
    },
    {
      icon: FileText,
      label: 'Library',
      to: '/app/library',
      description: 'Upload and manage your PDFs',
    },
    {
      icon: CalendarDays,
      label: 'Planner',
      to: '/app/planner',
      description: 'Build your study schedule',
    },
    {
      icon: ClipboardList,
      label: 'Practice',
      to: '/app/practice',
      description: 'Generate quizzes and tests',
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Welcome */}
      <div>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-2xl font-bold text-slate-900 dark:text-white"
        >
          Welcome back, {displayName}
        </motion.h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Here's what's happening with your study today.
        </p>
      </div>

      {/* Stats error */}
      {error && !loading && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <ErrorBanner message={error} />
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={fetchStats}
            className="shrink-0"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </Button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <StatCard
              icon={Flame}
              label="Study streak"
              value={
                stats?.streak != null
                  ? `${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`
                  : '—'
              }
              delay={0}
            />

            <StatCard
              icon={CheckCircle2}
              label="Tasks done"
              value={stats?.tasksCompleted ?? '—'}
              delay={0.05}
            />

            <StatCard
              icon={ClipboardList}
              label="Quizzes taken"
              value={stats?.quizzesTaken ?? '—'}
              delay={0.1}
            />

            <StatCard
              icon={TrendingUp}
              label="Avg score"
              value={stats?.avgScore ?? '—'}
              delay={0.15}
            />
          </>
        )}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Quick actions
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((a, i) => (
            <MotionCard key={a.label} delay={i * 0.05} hover>
              <Link to={a.to} className="block">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]">
                  <a.icon className="h-6 w-6 text-[var(--accent)]" />
                </div>

                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {a.label}
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {a.description}
                </p>

                <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--accent)]">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            </MotionCard>
          ))}
        </div>
      </div>

      {/* Today's tasks & recent documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Today's tasks
            </h2>

            <Link
              to="/app/planner"
              className="text-sm text-[var(--accent)] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="card divide-y divide-slate-100 dark:divide-navy-800">
            <EmptyState
              icon={Clock}
              title="No tasks scheduled"
              message="Create a study plan to see your tasks here."
              action={
                <Link to="/app/planner" className="btn-primary">
                  Create a plan
                </Link>
              }
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Recent documents
            </h2>

            <Link
              to="/app/library"
              className="text-sm text-[var(--accent)] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="card divide-y divide-slate-100 dark:divide-navy-800">
            <EmptyState
              icon={FileText}
              title="No documents yet"
              message="Upload a PDF to start chatting with your materials."
              action={
                <Link to="/app/library" className="btn-primary">
                  Upload a document
                </Link>
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, delay }) {
  return (
    <MotionCard delay={delay} className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-light)] dark:bg-[var(--accent-muted)] shrink-0">
        <Icon className="h-6 w-6 text-[var(--accent)]" />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {label}
        </p>

        <p className="text-2xl font-bold text-slate-900 dark:text-white">
          {value}
        </p>
      </div>
    </MotionCard>
  );
}
