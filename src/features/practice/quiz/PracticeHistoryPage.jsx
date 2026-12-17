
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Eye,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { fetchHistory } from '@/services/quizSession';
import { buildAnalytics } from '@/features/practice/quiz/quizAnalytics';
import { formatDateTime } from '@/features/practice/quiz/quizFormat';

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent-muted)]">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

function RecentChart({ items }) {
  if (items.length === 0) return null;

  return (
    <div
      className="flex h-40 items-end gap-2"
      role="img"
      aria-label="Scores of your most recent attempts"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="flex h-full flex-1 flex-col justify-end gap-1"
          title={`${item.label}: ${item.score}%`}
        >
          <span className="text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {item.score}
          </span>
          <div
            className="w-full rounded-t-md bg-[var(--accent)] transition-all duration-500"
            style={{ height: `${Math.max(item.score, 4)}%` }}
          />
        </div>
      ))}
    </div>
  );
}

export default function PracticeHistoryPage() {
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [attempts, setAttempts] = useState([]);

  const load = useCallback(async () => {
    setPhase('loading');
    setError('');

    try {
      const history = await fetchHistory();
      setAttempts(history.attempts);
      setAnalytics(buildAnalytics(history.attempts, history.responses));
      setPhase('ready');
    } catch (err) {
      setError(err.message || 'Could not load your history.');
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (phase === 'loading') {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          to="/app/practice"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Practice Center
        </Link>

        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const {
    completedCount,
    averageScore,
    bestScore,
    latest,
    changeSinceFirst,
    recent,
    subjects,
    missed,
  } = analytics;

  const TrendIcon =
    changeSinceFirst !== null && changeSinceFirst < 0
      ? TrendingDown
      : TrendingUp;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/app/practice"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Practice Center
          </Link>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Quiz history and analytics
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Based only on quizzes you have submitted.
          </p>
        </div>
      </div>

      {completedCount === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <BarChart3 className="h-9 w-9 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No completed quizzes yet. Take a quiz from the Practice Center to see your results here.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={Target}
              label="Quizzes completed"
              value={completedCount}
            />

            <StatCard
              icon={BarChart3}
              label="Average score"
              value={`${averageScore}%`}
            />

            <StatCard
              icon={Trophy}
              label="Best score"
              value={`${bestScore}%`}
            />

            <StatCard
              icon={TrendIcon}
              label="Change since first attempt"
              value={
                changeSinceFirst === null
                  ? '-'
                  : `${changeSinceFirst > 0 ? '+' : ''}${changeSinceFirst} pts`
              }
              hint={latest ? `Latest: ${latest.score}%` : undefined}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-6">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Recent performance
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Scores of your last {recent.length} attempts, oldest to newest.
              </p>

              <div className="mt-6">
                <RecentChart items={recent} />
              </div>
            </section>

            <section className="card p-6">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Accuracy by subject
              </h2>

              {subjects.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Answer some questions to see subject accuracy.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {subjects.map((subject) => (
                    <li key={subject.name}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-900 dark:text-white">
                          {subject.name}
                        </span>

                        <span className="text-slate-500 dark:text-slate-400">
                          {subject.correct}/{subject.total} ({subject.percent}%)
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                          style={{ width: `${subject.percent}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Questions you miss most
            </h2>

            {missed.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                No incorrect answers recorded yet.
              </p>
            ) : (
              <ol className="mt-4 space-y-3">
                {missed.map((item, index) => (
                  <li
                    key={item.question}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-semibold text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
                      {index + 1}
                    </span>

                    <span className="flex-1 text-slate-700 dark:text-slate-200">
                      {item.question}
                    </span>

                    <span className="shrink-0 text-slate-500 dark:text-slate-400">
                      missed {item.count}x
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              All attempts
            </h2>

            <ul className="mt-4 divide-y divide-slate-100 dark:divide-navy-800">
              {attempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {attempt.quizzes?.title ?? 'Untitled quiz'}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateTime(attempt.completed_at)} ·{' '}
                      <span className="capitalize">{attempt.mode}</span> mode ·{' '}
                      {attempt.correct_count}/{attempt.total_questions} correct
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-slate-900 dark:text-white">
                      {attempt.score}%
                    </span>

                    <Link
                      to={`/app/practice/attempt/${attempt.id}/results`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
                    >
                      <Eye className="h-4 w-4" />
                      Review
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
