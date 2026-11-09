import { Layers, Sparkles, Check, RotateCcw, EyeOff } from 'lucide-react';
import Card from '@/components/ui/Card';

export default function FlashcardMastery({ flashcardMetrics }) {
  const { totalCards = 0, knownCards = 0, revisionCards = 0, unseenCards = 0, retentionRate = null, totalReviews = 0 } = flashcardMetrics || {};

  const knownPct = totalCards > 0 ? Math.round((knownCards / totalCards) * 100) : 0;
  const revisionPct = totalCards > 0 ? Math.round((revisionCards / totalCards) * 100) : 0;
  const unseenPct = totalCards > 0 ? 100 - knownPct - revisionPct : 0;

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Flashcard Retention & Mastery
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Active recall retention status across all decks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {retentionRate !== null ? (
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              {retentionRate}% Mastered
            </span>
          ) : (
            <span className="text-xs text-slate-400">No cards yet</span>
          )}
        </div>
      </div>

      {totalCards === 0 ? (
        <div className="mt-6 flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-navy-800">
          <Layers className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            No flashcard decks found
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Generate flashcard decks in Practice Center to test and persist your active recall retention.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Stacked Progress Bar */}
          <div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
              <div
                className="bg-emerald-500 transition-all duration-500"
                style={{ width: `${knownPct}%` }}
                title={`Known: ${knownCards} (${knownPct}%)`}
              />
              <div
                className="bg-amber-400 transition-all duration-500"
                style={{ width: `${revisionPct}%` }}
                title={`Need Revision: ${revisionCards} (${revisionPct}%)`}
              />
              <div
                className="bg-slate-300 dark:bg-navy-700 transition-all duration-500"
                style={{ width: `${Math.max(unseenPct, 0)}%` }}
                title={`Unseen: ${unseenCards} (${unseenPct}%)`}
              />
            </div>
          </div>

          {/* Legend and Counts */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-navy-800 dark:bg-navy-800/40">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                <Check className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {knownCards} Known
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {knownPct}% of library
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-navy-800 dark:bg-navy-800/40">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
                <RotateCcw className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {revisionCards} Need Revision
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {revisionPct}% flagged
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-navy-800 dark:bg-navy-800/40">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-navy-700 dark:text-slate-300">
                <EyeOff className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {unseenCards} Not Reviewed
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {unseenPct}% pending
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
            <span>Total Cards in Library: <strong className="text-slate-700 dark:text-slate-300">{totalCards}</strong></span>
            <span>Total Reviews Completed: <strong className="text-slate-700 dark:text-slate-300">{totalReviews}</strong></span>
          </div>
        </div>
      )}
    </Card>
  );
}

