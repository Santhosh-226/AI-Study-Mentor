import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import Card from '@/components/ui/Card';

export default function StudyPlanProgress({ planProgress = [], taskMetrics }) {
  const { completed = 0, total = 0, completionRate = 0, formattedPlannedTime = '0m' } = taskMetrics || {};

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Study Plan & Schedule Completion
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Task execution progress across your structured study plans.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {completed} / {total} tasks completed ({completionRate}%)
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            {formattedPlannedTime} planned study time completed
          </span>
        </div>
      </div>

      {planProgress.length === 0 ? (
        <div className="mt-6 flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-navy-800">
          <Calendar className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            No active study plans found
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Create an AI study plan in the Planner to schedule daily tasks and track completion.
          </p>
          <Link
            to="/app/planner"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
          >
            Go to Study Planner <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {planProgress.map((plan) => (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-navy-800 dark:bg-navy-800/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 dark:text-white" title={plan.title}>
                    {plan.title}
                  </h3>
                  <span className="shrink-0 rounded-md bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                    {plan.subjectName}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{plan.completedTasks} / {plan.totalTasks} tasks</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{plan.percent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-700">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all duration-500 dark:bg-violet-400"
                      style={{ width: `${plan.percent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Exam Date countdown */}
              <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3 text-xs text-slate-500 dark:border-navy-700/60 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {plan.examDate ? plan.examDate : 'Self-paced'}
                </span>
                {plan.daysUntilExam !== null && (
                  <span className={`font-semibold ${
                    plan.daysUntilExam <= 7 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'
                  }`}>
                    {plan.daysUntilExam === 0 ? 'Exam is Today!' : `${plan.daysUntilExam}d left`}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

