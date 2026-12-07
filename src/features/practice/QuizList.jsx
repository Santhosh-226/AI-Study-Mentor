import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

const difficultyTone = { easy: 'success', medium: 'warning', hard: 'error' };

const colorText = {
  violet: 'text-violet-600 dark:text-violet-400',
  blue: 'text-blue-600 dark:text-blue-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
  orange: 'text-orange-600 dark:text-orange-400',
};

function QuizRow({ quiz, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(quiz);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  // `latest_attempt` is an optional field fetched from quiz_attempts.
  // When present, show "Retake" instead of "Start".
  const hasAttempt = Boolean(quiz.latest_attempt);
  const latestScore = quiz.latest_attempt?.score;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-violet-300 dark:border-navy-800 dark:hover:border-violet-700 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900 dark:text-white">{quiz.title}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {quiz.subjects?.name && (
            <span className={`font-medium ${colorText[quiz.subjects.color] || colorText.violet}`}>{quiz.subjects.name}</span>
          )}
          <span>{quiz.question_count} questions</span>
          <span>Created {new Date(quiz.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          {hasAttempt && latestScore !== null && latestScore !== undefined && (
            <span className="font-medium text-violet-600 dark:text-violet-400">Last score: {latestScore}%</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:shrink-0">
        <Badge tone={difficultyTone[quiz.difficulty] || 'default'} className="capitalize">{quiz.difficulty}</Badge>

        {/* Start / Retake button */}
        <Link
          to={`/app/practice/quiz/${quiz.id}`}
          className="btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          title={hasAttempt ? 'Start a new attempt (previous attempts are preserved)' : 'Start this quiz'}
        >
          {hasAttempt ? (
            <><RefreshCw className="h-3.5 w-3.5" /> Retake</>
          ) : (
            'Start'
          )}
        </Link>

        {/* Delete controls */}
        {confirming ? (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={deleting}>Keep</Button>
            <Button size="sm" className="!bg-rose-600 hover:!bg-rose-700" onClick={handleDelete} disabled={deleting}>
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Delete'}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20"
            aria-label={`Delete ${quiz.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function QuizList({ quizzes, onDelete }) {
  return (
    <div className="space-y-3">
      {quizzes.map((quiz) => (
        <QuizRow key={quiz.id} quiz={quiz} onDelete={onDelete} />
      ))}
      {quizzes.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <BookOpen className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400">No quizzes yet. Generate one from a topic or a PDF.</p>
        </div>
      )}
    </div>
  );
}
