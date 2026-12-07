import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock, Eye, Loader2, Play, RefreshCw, ShieldCheck } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { fetchQuizById } from '@/services/practice';
import { fetchCompletedAttempts, startQuizAttempt } from '@/services/quizSession';
import { EXAM_SECONDS_PER_QUESTION, formatDuration, formatDateTime } from '@/features/practice/quiz/quizFormat';

const MODES = [
  {
    value: 'practice',
    label: 'Practice',
    description: 'Get instant feedback and an explanation after every answer. No time limit.',
  },
  {
    value: 'exam',
    label: 'Exam',
    description: 'Answer under a timer. Feedback appears only after you submit, and the test submits itself when time runs out.',
  },
];

export default function QuizStartPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [mode, setMode] = useState('practice');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [startError, setStartError] = useState('');
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [quizRow, attemptRows] = await Promise.all([fetchQuizById(quizId), fetchCompletedAttempts(quizId)]);
      setQuiz(quizRow);
      setAttempts(attemptRows);
    } catch (err) {
      setLoadError(err.message || 'Could not load this quiz.');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStart = async (forceNew = false) => {
    if (starting) return;
    setStarting(true);
    setStartError('');
    try {
      const { attemptId } = await startQuizAttempt(quizId, mode, forceNew);
      navigate(`/app/practice/attempt/${attemptId}`);
    } catch (err) {
      setStartError(err.message || 'Could not start the quiz. Please try again.');
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (loadError || !quiz) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
          <ArrowLeft className="h-4 w-4" /> Back to Practice Center
        </Link>
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">{loadError || 'This quiz could not be found.'}</p>
          {loadError && (
            <Button variant="secondary" size="sm" onClick={load}>
              <RefreshCw className="h-4 w-4" /> Try again
            </Button>
          )}
        </div>
      </div>
    );
  }

  const questionCount = quiz.question_count ?? 0;
  const examMinutes = Math.round((questionCount * EXAM_SECONDS_PER_QUESTION) / 60);
  const hasAttempts = attempts.length > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
        <ArrowLeft className="h-4 w-4" /> Back to Practice Center
      </Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="default" className="capitalize">{quiz.difficulty}</Badge>
          {quiz.subjects?.name && <Badge tone="default">{quiz.subjects.name}</Badge>}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{quiz.title}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{questionCount} questions</p>

        {hasAttempts && (
          <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-violet-50 dark:bg-violet-900/20 px-3 py-2 text-sm text-violet-700 dark:text-violet-300">
            <span>Best score: <strong>{Math.max(...attempts.map((a) => a.score ?? 0))}%</strong></span>
            <span className="text-violet-400">·</span>
            <span>{attempts.length} attempt{attempts.length !== 1 ? 's' : ''}</span>
          </div>
        )}

        <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Choose a mode</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {MODES.map((option) => {
            const active = mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setMode(option.value)}
                aria-pressed={active}
                disabled={starting}
                className={`rounded-xl border p-4 text-left transition-all disabled:opacity-60 ${
                  active
                    ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 dark:bg-blue-900/20'
                    : 'border-slate-200 hover:border-blue-300 dark:border-navy-700 dark:hover:border-blue-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  {option.value === 'exam'
                    ? <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    : <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                  <span className="font-semibold text-slate-900 dark:text-white">{option.label}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{option.description}</p>
                {option.value === 'exam' && (
                  <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Time limit: {examMinutes} minute{examMinutes === 1 ? '' : 's'} ({EXAM_SECONDS_PER_QUESTION} seconds per question)
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {startError && <div className="mt-4"><ErrorBanner message={startError} /></div>}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {hasAttempts && (
            <Button
              variant="secondary"
              size="md"
              onClick={() => handleStart(true)}
              disabled={starting || questionCount === 0}
              title="Start a fresh attempt with shuffled questions (previous attempts are preserved)"
            >
              {starting
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Starting...</>
                : <><RefreshCw className="h-4 w-4" /> Retake (new attempt)</>}
            </Button>
          )}
          <Button size="md" onClick={() => handleStart(false)} disabled={starting || questionCount === 0}>
            {starting
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Starting...</>
              : <><Play className="h-4 w-4" /> {hasAttempts ? 'Resume / Start' : `Start ${mode === 'exam' ? 'Exam' : 'Practice'}`}</>}
          </Button>
        </div>
      </div>

      <section className="card p-6">
        <h2 className="font-semibold text-slate-900 dark:text-white">Previous attempts</h2>
        {attempts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">You have not completed this quiz yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-navy-800">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {formatDateTime(attempt.completed_at)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize">{attempt.mode}</span> mode · {attempt.correct_count}/{attempt.total_questions} correct · {formatDuration(attempt.time_spent_seconds)}
                    {attempt.timed_out ? ' · time ran out' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{attempt.score}%</span>
                  <Link
                    to={`/app/practice/attempt/${attempt.id}/results`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <Eye className="h-4 w-4" /> View results
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
