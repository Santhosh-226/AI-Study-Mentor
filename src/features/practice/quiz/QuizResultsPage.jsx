import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Loader2, MinusCircle, RefreshCw, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { fetchQuizResults, startQuizAttempt } from '@/services/quizSession';
import { formatDuration } from '@/features/practice/quiz/quizFormat';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function StatTile({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-xl font-bold text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}

function ReviewItem({ item, index }) {
  const unanswered = item.selectedIndex === null;
  const status = unanswered ? 'unanswered' : item.isCorrect ? 'correct' : 'incorrect';
  const statusMeta = {
    correct: { label: 'Correct', tone: 'success' },
    incorrect: { label: 'Incorrect', tone: 'error' },
    unanswered: { label: 'Unanswered', tone: 'warning' },
  }[status];

  return (
    <li className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Question {index + 1}</p>
        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
      </div>
      <p className="mt-3 font-semibold leading-snug text-slate-900 dark:text-white">{item.question}</p>

      <ul className="mt-4 space-y-2 text-sm">
        {item.options.map((option, optionIndex) => {
          const isCorrect = optionIndex === item.correctIndex;
          const isChosen = optionIndex === item.selectedIndex;
          const isWrongChoice = isChosen && !isCorrect;
          return (
            <li
              key={optionIndex}
              className={`flex items-start gap-3 rounded-lg border px-3 py-2 ${
                isCorrect
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-100'
                  : isWrongChoice
                    ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-100'
                    : 'border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="font-semibold">{OPTION_LETTERS[optionIndex]}.</span>
              <span className="flex-1">{option}</span>
              {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
              {isWrongChoice && <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />}
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">Your answer:</span>{' '}
        {unanswered ? 'No answer' : `${OPTION_LETTERS[item.selectedIndex]}`}
        {' · '}
        <span className="font-semibold text-slate-900 dark:text-white">Correct answer:</span>{' '}
        {OPTION_LETTERS[item.correctIndex]}
      </p>
      {item.explanation && (
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-600 dark:bg-navy-900 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">Explanation:</span> {item.explanation}
        </p>
      )}
    </li>
  );
}

export default function QuizResultsPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPhase('loading');
      setError('');
      try {
        const result = await fetchQuizResults(attemptId);
        if (cancelled) return;
        setData(result);
        setPhase('ready');
      } catch (err) {
        if (cancelled) return;
        if (err.code === 'in_progress') {
          navigate(`/app/practice/attempt/${attemptId}`, { replace: true });
          return;
        }
        setError(err.message || 'Could not load these results.');
        setPhase('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attemptId, navigate]);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    setRetryError('');
    try {
      const { attemptId: newId } = await startQuizAttempt(data.attempt.quizId, data.attempt.mode);
      navigate(`/app/practice/attempt/${newId}`);
    } catch (err) {
      setRetryError(err.message || 'Could not start a new attempt.');
      setRetrying(false);
    }
  };

  if (phase === 'loading') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
          <ArrowLeft className="h-4 w-4" /> Back to Practice Center
        </Link>
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">{error}</p>
          <Button variant="secondary" size="sm" onClick={() => navigate(0)}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </div>
      </div>
    );
  }

  const { attempt, questions } = data;
  const incorrectCount = attempt.totalQuestions - attempt.correctCount - attempt.unansweredCount;
  const scoreTone = attempt.percentage >= 70
    ? 'text-emerald-600 dark:text-emerald-400'
    : attempt.percentage >= 40
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
        <ArrowLeft className="h-4 w-4" /> Back to Practice Center
      </Link>

      <section className="card p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="default" className="capitalize">{attempt.mode} mode</Badge>
              {attempt.timedOut && <Badge tone="warning">Time ran out</Badge>}
            </div>
            <h1 className="mt-3 truncate text-2xl font-bold text-slate-900 dark:text-white">{attempt.quizTitle}</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {attempt.correctCount} of {attempt.totalQuestions} correct
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Score</p>
            <p className={`text-5xl font-bold tabular-nums ${scoreTone}`}>{attempt.percentage}%</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile icon={CheckCircle2} label="Correct" value={attempt.correctCount} tone="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
          <StatTile icon={XCircle} label="Incorrect" value={incorrectCount} tone="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" />
          <StatTile icon={MinusCircle} label="Unanswered" value={attempt.unansweredCount} tone="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
          <StatTile icon={Clock} label="Time taken" value={formatDuration(attempt.timeSpentSeconds)} tone="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
        </div>

        {retryError && <div className="mt-5"><ErrorBanner message={retryError} /></div>}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button size="md" onClick={handleRetry} disabled={retrying}>
            {retrying ? <><Loader2 className="h-4 w-4 animate-spin" /> Starting...</> : <><RotateCcw className="h-4 w-4" /> Retry quiz</>}
          </Button>
          <Button variant="secondary" size="md" onClick={() => document.getElementById('review')?.scrollIntoView({ behavior: 'smooth' })}>
            Review answers
          </Button>
          <Button variant="secondary" size="md" onClick={() => navigate('/app/practice')}>
            Return to Practice Center
          </Button>
          <Button variant="ghost" size="md" onClick={() => navigate('/app/practice', { state: { openGenerator: true } })}>
            <Sparkles className="h-4 w-4" /> Generate another quiz
          </Button>
        </div>
      </section>

      <section id="review" className="space-y-4 scroll-mt-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Question review</h2>
        <ol className="space-y-4">
          {questions.map((item, index) => (
            <ReviewItem key={item.questionId} item={item} index={index} />
          ))}
        </ol>
      </section>
    </div>
  );
}
