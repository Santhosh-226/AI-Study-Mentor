const STATE_CLASSES = {
  current: 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-navy-950',
  answered: 'bg-blue-600 text-white border-blue-600',
  unanswered: 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-navy-900 dark:text-slate-300 dark:border-navy-700 dark:hover:bg-navy-800',
};

export default function QuizNavigator({ questions, answers, marked, currentIndex, onSelect }) {
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Question navigator</h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">{answeredCount}/{questions.length} answered</span>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {questions.map((q, index) => {
          const isAnswered = answers[q.id] !== undefined;
          const isMarked = marked.has(q.id);
          const isCurrent = index === currentIndex;
          const state = isAnswered ? 'answered' : 'unanswered';
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Question ${index + 1}${isAnswered ? ', answered' : ', not answered'}${isMarked ? ', marked for review' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              className={`relative flex h-10 items-center justify-center rounded-lg border text-sm font-semibold transition-all ${STATE_CLASSES[state]} ${isCurrent ? STATE_CLASSES.current : ''}`}
            >
              {index + 1}
              {isMarked && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400 dark:border-navy-900" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-blue-600" /> Answered</p>
        <p className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-slate-300 dark:border-navy-700" /> Not answered</p>
        <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Marked for review</p>
      </div>
    </div>
  );
}
