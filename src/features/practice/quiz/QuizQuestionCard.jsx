import { CheckCircle2, Flag, Loader2, XCircle } from 'lucide-react';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function optionClasses({ isSelected, isCorrect, isWrong, locked }) {
  if (isCorrect) {
    return 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-900/25 dark:text-emerald-100';
  }
  if (isWrong) {
    return 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-900/25 dark:text-rose-100';
  }
  if (isSelected) {
    return 'border-blue-500 bg-blue-50 text-slate-900 ring-1 ring-blue-500 dark:bg-blue-900/25 dark:text-white';
  }
  return `border-slate-200 bg-white text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200 ${
    locked ? '' : 'hover:border-blue-300 hover:bg-slate-50 dark:hover:border-blue-700 dark:hover:bg-navy-800'
  }`;
}

export default function QuizQuestionCard({
  question,
  number,
  total,
  mode,
  selectedIndex,
  feedback,
  saving,
  marked,
  onToggleMark,
  onSelect,
}) {
  const isPractice = mode === 'practice';
  const locked = isPractice && selectedIndex !== undefined;
  const showFeedback = isPractice && !!feedback;
  const awaitingFeedback = isPractice && selectedIndex !== undefined && !feedback;

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Question {number} of {total}
        </p>
        <button
          type="button"
          onClick={onToggleMark}
          aria-pressed={marked}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            marked
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
              : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-navy-800'
          }`}
        >
          <Flag className="h-3.5 w-3.5" />
          {marked ? 'Marked for review' : 'Mark for review'}
        </button>
      </div>

      <h2 className="mt-4 text-lg font-semibold leading-snug text-slate-900 dark:text-white">{question.question}</h2>

      <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Answer options">
        {question.options.map((option, index) => {
          const isSelected = selectedIndex === index;
          const isCorrect = showFeedback && feedback.correctIndex === index;
          const isWrong = showFeedback && isSelected && !feedback.isCorrect;
          const disabled = saving || locked;
          return (
            <button
              key={index}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelect(index)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all disabled:cursor-default ${optionClasses({ isSelected, isCorrect, isWrong, locked })}`}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-semibold">
                {OPTION_LETTERS[index]}
              </span>
              <span className="flex-1 leading-relaxed">{option}</span>
              {isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
              {isWrong && <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />}
            </button>
          );
        })}
      </div>

      {saving && (
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving your answer...
        </p>
      )}

      {awaitingFeedback && !saving && (
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading feedback...
        </p>
      )}

      {showFeedback && (
        <div
          className={`mt-5 rounded-xl border p-4 text-sm ${
            feedback.isCorrect
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-100'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-100'
          }`}
        >
          <p className="font-semibold">{feedback.isCorrect ? 'Correct' : 'Not quite'}</p>
          {feedback.explanation && <p className="mt-1 leading-relaxed">{feedback.explanation}</p>}
        </div>
      )}
    </div>
  );
}
