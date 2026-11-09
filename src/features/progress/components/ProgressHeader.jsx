import { RefreshCw, Calendar } from 'lucide-react';
import { TIME_RANGES } from '../analyticsEngine';

export default function ProgressHeader({ timeRange, onTimeRangeChange, onRefresh, loading }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Progress & Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Real learning metrics, study streaks, and topic performance from your actual records.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Time Filter Pills */}
        <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 dark:bg-navy-800">
          {TIME_RANGES.map((range) => {
            const active = timeRange === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() => onTimeRangeChange(range.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-navy-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>

        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh analytics data"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:bg-navy-700"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-violet-600' : ''}`} />
        </button>
      </div>
    </div>
  );
}

