import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Clock, Loader2, RefreshCw, Send } from 'lucide-react';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';
import ModalShell from '@/components/ui/ModalShell';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useExam } from '@/context/ExamContext';
import { loadQuizAttempt, saveQuizAnswer, submitQuizAttempt } from '@/services/quizSession';
import QuizNavigator from '@/features/practice/quiz/QuizNavigator';
import QuizQuestionCard from '@/features/practice/quiz/QuizQuestionCard';
import { formatDuration } from '@/features/practice/quiz/quizFormat';

const WARNING_SECONDS = 60;
const CRITICAL_SECONDS = 10;

function timerClasses(seconds) {
  if (seconds <= CRITICAL_SECONDS) return 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse dark:border-rose-700 dark:bg-rose-900/30 dark:text-rose-300';
  if (seconds <= WARNING_SECONDS) return 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300';
  return 'border-slate-200 bg-white text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200';
}

export default function QuizSessionPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { startExamLock, clearExamLock } = useExam();

  const [phase, setPhase] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState({});
  const [marked, setMarked] = useState(() => new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savingQuestionId, setSavingQuestionId] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const goToResults = useCallback(() => {
    clearExamLock();
    navigate(`/app/practice/attempt/${attemptId}/results`, { replace: true });
  }, [attemptId, navigate, clearExamLock]);

  const load = useCallback(async () => {
    setPhase('loading');
    setLoadError('');
    try {
      const data = await loadQuizAttempt(attemptId);
      if (data.status === 'completed') {
        goToResults();
        return;
      }
      setAttempt(data.attempt);
      setQuestions(data.questions);
      setAnswers(data.answers ?? {});
      setFeedback({});
      setCurrentIndex(0);
      setServerOffsetMs(Date.parse(data.serverTime) - Date.now());
      setNow(Date.now());
      setPhase('ready');
    } catch (err) {
      setLoadError(err.message || 'Could not open this quiz attempt.');
      setPhase('error');
    }
  }, [attemptId, goToResults]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setConfirming(false);
    try {
      await submitQuizAttempt(attemptId);
      goToResults();
    } catch (err) {
      if (err.code === 'completed') {
        goToResults();
        return;
      }
      submittingRef.current = false;
      setSubmitting(false);
      toast({ title: 'Submit failed', message: err.message, tone: 'error' });
    }
  }, [attemptId, goToResults, toast]);

  const deadlineMs = attempt?.deadline ? Date.parse(attempt.deadline) : null;
  const remainingSeconds = deadlineMs === null
    ? null
    : Math.max(0, Math.ceil((deadlineMs - (now + serverOffsetMs)) / 1000));

  useEffect(() => {
    if (phase !== 'ready' || deadlineMs === null) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [phase, deadlineMs]);

  useEffect(() => {
    if (phase !== 'ready' || remainingSeconds !== 0 || submittingRef.current) return;
    toast({ title: 'Time is up', message: 'Your answers were submitted automatically.', tone: 'warning' });
    handleSubmit();
  }, [phase, remainingSeconds, handleSubmit, toast]);

  // Lock navigation during active exam
  useEffect(() => {
    if (phase === 'ready' && attempt?.mode === 'exam' && !submitting) {
      startExamLock({ attemptId, quizTitle: attempt.quizTitle });
    }
  }, [phase, attempt?.mode, attempt?.quizTitle, attemptId, submitting, startExamLock]);

  // If loading the attempt fails with an error, release the lock
  useEffect(() => {
    if (phase === 'error') {
      clearExamLock();
    }
  }, [phase, clearExamLock]);

  // Browser beforeunload warning during active exam
  useEffect(() => {
    if (phase !== 'ready' || attempt?.mode !== 'exam' || submitting) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase, attempt?.mode, submitting]);

  const currentQuestion = questions[currentIndex];
  const selectedFor = (question) => answers[question.id];
  const isPractice = attempt?.mode === 'practice';

  useEffect(() => {
    if (phase !== 'ready' || !isPractice || !currentQuestion) return undefined;
    const storedIndex = answers[currentQuestion.id];
    if (storedIndex === undefined || feedback[currentQuestion.id] || savingQuestionId === currentQuestion.id) {
      return undefined;
    }
    let cancelled = false;
    saveQuizAnswer({ attemptId, questionId: currentQuestion.id, selectedIndex: storedIndex })
      .then((result) => {
        if (!cancelled) setFeedback((prev) => ({ ...prev, [currentQuestion.id]: result }));
      })
      .catch((err) => {
        if (!cancelled) setSaveError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [phase, isPractice, currentQuestion, answers, feedback, savingQuestionId, attemptId]);

  const handleSelect = async (index) => {
    const question = currentQuestion;
    if (!question || submittingRef.current || savingQuestionId) return;
    if (isPractice && selectedFor(question) !== undefined) return;
    if (!isPractice && selectedFor(question) === index) return;

    const previous = selectedFor(question);
    setSavingQuestionId(question.id);
    setSaveError('');
    setAnswers((prev) => ({ ...prev, [question.id]: index }));
    try {
      const result = await saveQuizAnswer({ attemptId, questionId: question.id, selectedIndex: index });
      if (isPractice) setFeedback((prev) => ({ ...prev, [question.id]: result }));
    } catch (err) {
      setAnswers((prev) => {
        const next = { ...prev };
        if (previous === undefined) delete next[question.id];
        else next[question.id] = previous;
        return next;
      });
      if (err.code === 'completed') {
        goToResults();
        return;
      }
      if (err.code === 'expired') {
        handleSubmit();
        return;
      }
      setSaveError(err.message || 'Your answer could not be saved. Please try again.');
    } finally {
      setSavingQuestionId(null);
    }
  };

  const toggleMark = (questionId) => {
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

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
        <button type="button" onClick={() => { clearExamLock(); navigate('/app/practice'); }} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
          <ArrowLeft className="h-4 w-4" /> Back to Practice Center
        </button>
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </div>
      </div>
    );
  }

  const total = questions.length;
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const unansweredCount = total - answeredCount;
  const progressPercent = total === 0 ? 0 : Math.round((answeredCount / total) * 100);
  const isLast = currentIndex === total - 1;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {isPractice ? 'Practice mode' : 'Exam mode'}
          </p>
          <h1 className="truncate text-lg font-bold text-slate-900 dark:text-white">{attempt.quizTitle}</h1>
        </div>
        <div className="flex items-center gap-3">
          {remainingSeconds !== null && (
            <div className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-sm font-semibold tabular-nums ${timerClasses(remainingSeconds)}`} role="timer" aria-label="Time remaining">
              <Clock className="h-4 w-4" />
              {formatDuration(remainingSeconds)}
            </div>
          )}
          <Button size="sm" onClick={() => setConfirming(true)} disabled={submitting}>
            {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</> : <><Send className="h-4 w-4" /> Submit</>}
          </Button>
        </div>
      </div>

      {remainingSeconds !== null && remainingSeconds <= WARNING_SECONDS && remainingSeconds > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
          Less than a minute left. Your answers will be submitted automatically when time runs out.
        </div>
      )}

      <div>
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>{answeredCount} of {total} answered</span>
          <span>{progressPercent}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-500" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      {saveError && <ErrorBanner message={saveError} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <QuizQuestionCard
            key={currentQuestion.id}
            question={currentQuestion}
            number={currentIndex + 1}
            total={total}
            mode={attempt.mode}
            selectedIndex={selectedFor(currentQuestion)}
            feedback={feedback[currentQuestion.id]}
            saving={savingQuestionId === currentQuestion.id}
            marked={marked.has(currentQuestion.id)}
            onToggleMark={() => toggleMark(currentQuestion.id)}
            onSelect={handleSelect}
          />

          <div className="flex items-center justify-between gap-3">
            <Button variant="secondary" size="md" onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))} disabled={currentIndex === 0}>
              <ArrowLeft className="h-4 w-4" /> Previous
            </Button>
            {isLast ? (
              <Button size="md" onClick={() => setConfirming(true)} disabled={submitting}>
                <Send className="h-4 w-4" /> Review and submit
              </Button>
            ) : (
              <Button size="md" onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}>
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        <QuizNavigator
          questions={questions}
          answers={answers}
          marked={marked}
          currentIndex={currentIndex}
          onSelect={setCurrentIndex}
        />
      </div>

      {confirming && (
        <ModalShell title="Submit your quiz?" onClose={() => setConfirming(false)} maxWidth="max-w-md">
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>You cannot change your answers after submitting.</p>
            <ul className="space-y-1.5 rounded-xl bg-slate-50 p-4 dark:bg-navy-900">
              <li><span className="font-semibold text-slate-900 dark:text-white">{answeredCount}</span> answered</li>
              <li><span className="font-semibold text-slate-900 dark:text-white">{unansweredCount}</span> unanswered{unansweredCount > 0 ? ' (scored as incorrect)' : ''}</li>
              <li><span className="font-semibold text-slate-900 dark:text-white">{marked.size}</span> marked for review</li>
            </ul>
          </div>
          <div className="mt-5 flex gap-3">
            <Button variant="secondary" size="md" className="flex-1" onClick={() => setConfirming(false)} disabled={submitting}>
              Keep working
            </Button>
            <Button size="md" className="flex-1" onClick={handleSubmit} disabled={submitting}>
              {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</> : 'Submit now'}
            </Button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
