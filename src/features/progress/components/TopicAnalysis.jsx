import { CheckCircle2, AlertTriangle, HelpCircle, BookOpen } from 'lucide-react';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { MIN_TOPIC_QUESTIONS } from '../analyticsEngine';

export default function TopicAnalysis({ topicAnalysis }) {
  const { strongTopics = [], moderateTopics = [], needsFocusTopics = [], insufficientDataTopics = [], totalTopicsTracked = 0 } = topicAnalysis || {};

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Topic & Concept Mastery
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Categorized by accuracy across your answered questions (requires &ge; {MIN_TOPIC_QUESTIONS} answered questions for confidence).
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {totalTopicsTracked} {totalTopicsTracked === 1 ? 'topic' : 'topics'} evaluated
        </span>
      </div>

      {totalTopicsTracked === 0 ? (
        <div className="mt-6 flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-navy-800">
          <BookOpen className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            No topic data available yet
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Answer questions in practice quizzes or exams to identify your strong and weak concepts.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Strong Topics */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Strong Topics (&ge; 75%)
              </h3>
              <span className="ml-auto text-xs text-slate-400">
                {strongTopics.length}
              </span>
            </div>

            {strongTopics.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500 dark:bg-navy-800/50 dark:text-slate-400">
                No topics currently meet the &ge; 75% accuracy threshold with {MIN_TOPIC_QUESTIONS}+ answered questions.
              </p>
            ) : (
              <div className="space-y-2">
                {strongTopics.map((t) => (
                  <div
                    key={t.topic}
                    className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 dark:border-emerald-900/30 dark:bg-emerald-950/20"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {t.topic}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.correctAnswered} / {t.totalAnswered} correct ({t.subjectName})
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                      {t.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Needs Focus Topics */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Needs Focus (&lt; 60%)
              </h3>
              <span className="ml-auto text-xs text-slate-400">
                {needsFocusTopics.length}
              </span>
            </div>

            {needsFocusTopics.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500 dark:bg-navy-800/50 dark:text-slate-400">
                Great job! No topics currently fall below the 60% accuracy threshold.
              </p>
            ) : (
              <div className="space-y-2">
                {needsFocusTopics.map((t) => (
                  <div
                    key={t.topic}
                    className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/50 p-3 dark:border-rose-900/30 dark:bg-rose-950/20"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {t.topic}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.correctAnswered} / {t.totalAnswered} correct ({t.subjectName})
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-900/50 dark:text-rose-300">
                      {t.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Moderate Topics (if any) */}
          {moderateTopics.length > 0 && (
            <div className="space-y-3 lg:col-span-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Moderate Understanding (60% – 74%)
                </h3>
                <span className="ml-auto text-xs text-slate-400">
                  {moderateTopics.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {moderateTopics.map((t) => (
                  <div
                    key={t.topic}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-navy-800 dark:bg-navy-800/40"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {t.topic}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.correctAnswered} / {t.totalAnswered} correct
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                      {t.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Insufficient Data Topics */}
          {insufficientDataTopics.length > 0 && (
            <div className="border-t border-slate-100 pt-4 lg:col-span-2 dark:border-navy-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Pending More Data (&lt; {MIN_TOPIC_QUESTIONS} questions answered):</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {insufficientDataTopics.map((t) => (
                  <span
                    key={t.topic}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300"
                    title={`Only ${t.totalAnswered} question(s) answered so far`}
                  >
                    <span className="font-medium">{t.topic}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      ({t.totalAnswered}/{MIN_TOPIC_QUESTIONS} answered)
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

