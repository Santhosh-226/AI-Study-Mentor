import { Calendar } from 'lucide-react';
import Card from '@/components/ui/Card';

export default function ActivityChart({ dailyActivity = [], timeRangeLabel = '' }) {
  const maxEvents = Math.max(...dailyActivity.map((d) => d.totalEvents), 1);
  const totalPeriodEvents = dailyActivity.reduce((sum, d) => sum + d.totalEvents, 0);

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Daily Study Activity ({timeRangeLabel})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Recorded study actions: completed quizzes, finished planner tasks, and individual cards reviewed.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {totalPeriodEvents} total {totalPeriodEvents === 1 ? 'action' : 'actions'}
          </span>
        </div>
      </div>

      {totalPeriodEvents === 0 ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-navy-800">
          <Calendar className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            No study actions recorded in this timeframe
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Complete a practice quiz, mark a study task as done, or review flashcards to see your daily activity.
          </p>
        </div>
      ) : (
        <div className="mt-6">
          {/* Bar Chart Container */}
          <div
            className="flex h-44 items-end gap-1.5 sm:gap-2"
            role="img"
            aria-label="Daily study activity chart"
          >
            {dailyActivity.map((day) => {
              const heightPercent = day.totalEvents > 0
                ? Math.max(Math.round((day.totalEvents / maxEvents) * 100), 12)
                : 4;

              const tooltipParts = [];
              if (day.quizCount > 0) tooltipParts.push(`${day.quizCount} quiz${day.quizCount > 1 ? 'zes' : ''}`);
              if (day.taskCount > 0) tooltipParts.push(`${day.taskCount} task${day.taskCount > 1 ? 's' : ''}`);
              if (day.cardCount > 0) tooltipParts.push(`${day.cardCount} card${day.cardCount > 1 ? 's' : ''} reviewed`);
              const tooltip = `${day.label}: ${day.totalEvents} action(s)${tooltipParts.length ? ` (${tooltipParts.join(', ')})` : ''}`;

              return (
                <div
                  key={day.date}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                  title={tooltip}
                >
                  {/* Tooltip on hover */}
                  <div className="pointer-events-none absolute -top-10 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-lg group-hover:block dark:bg-slate-100 dark:text-slate-900">
                    {day.label}: {day.totalEvents} action(s)
                  </div>

                  {/* Value on top of bar if active */}
                  {day.totalEvents > 0 && (
                    <span className="mb-1 text-center text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                      {day.totalEvents}
                    </span>
                  )}

                  {/* The Bar */}
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      day.totalEvents > 0
                        ? 'bg-gradient-to-t from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 dark:from-violet-500 dark:to-violet-400'
                        : 'bg-slate-100 dark:bg-navy-800'
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  />

                  {/* Date label at bottom */}
                  <span className="mt-2 block truncate text-center text-[10px] text-slate-400 dark:text-slate-500">
                    {day.label.split(',')[0]}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-5 flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-600 dark:bg-violet-400" />
                Active Study Day
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 dark:bg-navy-800" />
                No Activity
              </span>
            </div>
            <span className="text-[11px]">Aggregates completed quizzes, finished tasks, and cards reviewed</span>
          </div>
        </div>
      )}
    </Card>
  );
}
