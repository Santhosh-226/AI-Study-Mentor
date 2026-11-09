import { TrendingUp, Award, Clock } from 'lucide-react';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { formatDuration } from '../analyticsEngine';

export default function ScoreTrendChart({ trend = [], avgScore = null, bestScore = null, activeSeconds = 0 }) {
  return (
    <Card className="p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Quiz & Exam Performance Trends
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Chronological scores from your completed practice and exam sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {avgScore !== null && (
            <Badge tone="primary">
              Avg: {avgScore}%
            </Badge>
          )}
          {bestScore !== null && (
            <Badge tone="success">
              Best: {bestScore}%
            </Badge>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" /> {formatDuration(activeSeconds)} active test time
          </span>
        </div>
      </div>

      {trend.length === 0 ? (
        <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-navy-800">
          <Award className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            No completed quizzes in this timeframe
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Take a quiz in Practice Center to begin tracking your score progression.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          {/* Relative container with average baseline */}
          <div className="relative flex h-44 items-end gap-2" role="img" aria-label="Scores of completed quizzes">
            {/* Average dotted line */}
            {avgScore !== null && (
              <div
                className="pointer-events-none absolute left-0 right-0 z-10 border-b border-dashed border-amber-500/70 dark:border-amber-400/70"
                style={{ bottom: `${Math.max(avgScore, 8)}%` }}
              >
                <span className="absolute -top-3 right-0 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  Avg {avgScore}%
                </span>
              </div>
            )}

            {/* Individual Attempt Bars */}
            {trend.map((item, index) => {
              const isExam = item.mode === 'exam';
              const barColor = item.score >= 75
                ? 'bg-emerald-500 hover:bg-emerald-400'
                : item.score >= 60
                ? 'bg-amber-500 hover:bg-amber-400'
                : 'bg-rose-500 hover:bg-rose-400';

              const heightPercent = Math.max(item.score, 8);

              return (
                <div
                  key={item.id}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                  title={`${item.title} (${item.mode}): ${item.score}%`}
                >
                  {/* Tooltip */}
                  <div className="pointer-events-none absolute -top-12 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover:block dark:bg-slate-100 dark:text-slate-900">
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-[10px] text-slate-300 dark:text-slate-600">
                      Score: {item.score}% · {item.mode} mode
                    </p>
                  </div>

                  {/* Score label */}
                  <span className="mb-1 text-center text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                    {item.score}%
                  </span>

                  {/* Bar */}
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${barColor}`}
                    style={{ height: `${heightPercent}%` }}
                  />

                  {/* Mode tag indicator at bottom */}
                  <span className="mt-2 block truncate text-center text-[9px] uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {isExam ? 'Exam' : 'Quiz'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Footer note */}
          <div className="mt-4 flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                &ge; 75% High
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                60–74% Moderate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                &lt; 60% Low
              </span>
            </div>
            <span className="text-[11px]">Showing up to 15 recent attempts</span>
          </div>
        </div>
      )}
    </Card>
  );
}

