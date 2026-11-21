import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, FileText, CalendarDays, ClipboardList, ArrowRight, Clock, CheckCircle2, TrendingUp, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MotionCard } from '@/components/ui/Card';
import EmptyState from '@/components/shared/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

export default function DashboardPage() {
  const { profile, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Student';

  useEffect(() => {
    async function fetchStats() {
      setLoading(true);
      try {
        const { data: activity, error } = await supabase
          .from('study_activity')
          .select('activity_type, created_at, metadata');

        if (error) throw error;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr = today.toISOString().slice(0, 10);

        // Study streak: consecutive days with activity
        const activityDates = [...new Set(
          (activity ?? []).map((a) => a.created_at.slice(0, 10))
        )].sort().reverse();

        let streak = 0;
        let checkDate = new Date();
        // Bug 4 fix: use a boolean flag for the one-time grace step instead
        // of `i--` which caused an infinite loop when activity was 2+ days old.
        let graceTaken = false;
        for (let i = 0; i < activityDates.length; i++) {
          const checkStr = checkDate.toISOString().slice(0, 10);
          if (activityDates[i] === checkStr) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
            graceTaken = false; // reset grace for each matching day
          } else {
            // If today has no activity yet, allow one step back so a streak
            // that ended yesterday is not broken prematurely.
            if (!graceTaken && activityDates[0] !== todayStr) {
              checkDate.setDate(checkDate.getDate() - 1);
              graceTaken = true;
              i--; // retry this index against the new checkDate (yesterday)
            } else {
              break; // streak is broken
            }
          }
        }

        const tasksCompleted = (activity ?? []).filter((a) => a.activity_type === 'task_completed').length;
        const quizzesTaken = (activity ?? []).filter((a) => a.activity_type === 'quiz_attempt').length;

        // Average quiz score from metadata
        const quizActivities = (activity ?? []).filter((a) => a.activity_type === 'quiz_attempt' && a.metadata?.score != null);
        const avgScore = quizActivities.length > 0
          ? Math.round(quizActivities.reduce((sum, a) => sum + a.metadata.score, 0) / quizActivities.length)
          : null;

        setStats({
          streak,
          tasksCompleted,
          quizzesTaken,
          avgScore: avgScore != null ? `${avgScore}%` : null,
        });
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const quickActions = [
    { icon: MessageSquare, label: 'AI Tutor', to: '/app/tutor', description: 'Ask questions about your documents' },
    { icon: FileText, label: 'Library', to: '/app/library', description: 'Upload and manage your PDFs' },
    { icon: CalendarDays, label: 'Planner', to: '/app/planner', description: 'Build your study schedule' },
    { icon: ClipboardList, label: 'Practice', to: '/app/practice', description: 'Generate quizzes and tests' },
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
            <StatCard icon={Flame} label="Study streak" value={stats?.streak != null ? `${stats.streak} days` : '—'} delay={0} />
            <StatCard icon={CheckCircle2} label="Tasks done" value={stats?.tasksCompleted ?? '—'} delay={0.05} />
            <StatCard icon={ClipboardList} label="Quizzes taken" value={stats?.quizzesTaken ?? '—'} delay={0.1} />
            <StatCard icon={TrendingUp} label="Avg score" value={stats?.avgScore ?? '—'} delay={0.15} />
          </>
        )}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Quick actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((a, i) => (
            <MotionCard key={a.label} delay={i * 0.05} hover>
              <Link to={a.to} className="block">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-900/30">
                  <a.icon className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{a.label}</h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{a.description}</p>
                <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-violet-600 dark:text-violet-400">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            </MotionCard>
          ))}
        </div>
      </div>

      {/* Today's tasks & recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Today's tasks</h2>
            <Link to="/app/planner" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">View all</Link>
          </div>
          <div className="card divide-y divide-slate-100 dark:divide-navy-800">
            <EmptyState icon={Clock} title="No tasks scheduled" message="Create a study plan to see your tasks here." action={<Link to="/app/planner" className="btn-primary">Create a plan</Link>} />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent documents</h2>
            <Link to="/app/library" className="text-sm text-violet-600 dark:text-violet-400 hover:underline">View all</Link>
          </div>
          <div className="card divide-y divide-slate-100 dark:divide-navy-800">
            <EmptyState icon={FileText} title="No documents yet" message="Upload a PDF to start chatting with your materials." action={<Link to="/app/library" className="btn-primary">Upload a document</Link>} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, delay }) {
  return (
    <MotionCard delay={delay} className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-900/30 shrink-0">
        <Icon className="h-6 w-6 text-violet-600 dark:text-violet-400" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{label}</p>
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      </div>
    </MotionCard>
  );
}
