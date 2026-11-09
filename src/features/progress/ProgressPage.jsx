import { useState, useEffect, useCallback, useMemo } from 'react';
import { Target, Layers, Clock, CheckCircle2, Flame, AlertCircle, RefreshCw } from 'lucide-react';
import Button from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { fetchProgressData } from '@/services/analytics';
import { computeProgressAnalytics } from './analyticsEngine';
import ProgressHeader from './components/ProgressHeader';
import MetricCard from './components/MetricCard';
import ActivityChart from './components/ActivityChart';
import ScoreTrendChart from './components/ScoreTrendChart';
import TopicAnalysis from './components/TopicAnalysis';
import FlashcardMastery from './components/FlashcardMastery';
import StudyPlanProgress from './components/StudyPlanProgress';

export default function ProgressPage() {
  const [timeRange, setTimeRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rawData, setRawData] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProgressData();
      setRawData(data);
    } catch (err) {
      setError(err?.message || 'Failed to load progress analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Recompute analytics whenever timeRange or rawData changes
  const analytics = useMemo(() => {
    if (!rawData) return null;
    return computeProgressAnalytics(rawData, timeRange);
  }, [rawData, timeRange]);

  if (loading && !rawData) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-10 w-48 skeleton rounded-lg" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error && !rawData) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 pt-10">
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-10 w-10 text-rose-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Unable to Load Analytics
          </h2>
          <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">
            {error}
          </p>
          <Button variant="secondary" size="sm" onClick={loadData} className="mt-2">
            <RefreshCw className="h-4 w-4" /> Try Again
          </Button>
        </div>
      </div>
    );
  }

  const {
    streak = { currentStreak: 0, longestStreak: 0, activeDaysCount: 0 },
    quizMetrics = {},
    taskMetrics = {},
    flashcardMetrics = {},
    dailyActivity = [],
    topicAnalysis = {},
    planProgress = [],
    timeRange: activeRange = {},
  } = analytics || {};

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Page Header with Time Filters */}
      <ProgressHeader
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        onRefresh={loadData}
        loading={loading}
      />

      {/* 5 Distinct Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* 1. Average Quiz Score */}
        <MetricCard
          icon={Target}
          label="Avg Quiz Score"
          value={quizMetrics.avgScore !== null ? `${quizMetrics.avgScore}%` : '—'}
          sublabel={
            quizMetrics.completedCount > 0
              ? `Best: ${quizMetrics.bestScore}% · ${quizMetrics.completedCount} quiz${quizMetrics.completedCount > 1 ? 'zes' : ''}`
              : 'No quizzes taken'
          }
          tone="violet"
          delay={0}
        />

        {/* 2. Flashcard Retention */}
        <MetricCard
          icon={Layers}
          label="Flashcard Mastery"
          value={flashcardMetrics.retentionRate !== null ? `${flashcardMetrics.retentionRate}%` : '—'}
          sublabel={
            flashcardMetrics.totalCards > 0
              ? `${flashcardMetrics.knownCards} known / ${flashcardMetrics.totalCards} cards`
              : 'No cards in library'
          }
          tone="emerald"
          delay={0.05}
        />

        {/* 3. Active Quiz Time (Actual) */}
        <MetricCard
          icon={Clock}
          label="Active Quiz Time"
          value={quizMetrics.formattedTime}
          sublabel="Actual test answering time"
          tone="blue"
          delay={0.1}
        />

        {/* 4. Completed Task Time (Planned) */}
        <MetricCard
          icon={CheckCircle2}
          label="Planned Task Time"
          value={taskMetrics.formattedPlannedTime}
          sublabel={`${taskMetrics.completed} task${taskMetrics.completed === 1 ? '' : 's'} completed (planned duration)`}
          tone="amber"
          delay={0.15}
        />

        {/* 5. Study Streak */}
        <MetricCard
          icon={Flame}
          label="Study Streak"
          value={`${streak.currentStreak} ${streak.currentStreak === 1 ? 'Day' : 'Days'}`}
          sublabel={`Best: ${streak.longestStreak}d · ${streak.activeDaysCount} active days`}
          tone="rose"
          delay={0.2}
        />
      </div>

      {/* Daily Activity Chart */}
      <ActivityChart
        dailyActivity={dailyActivity}
        timeRangeLabel={activeRange.label}
      />

      {/* Quiz Performance Trends */}
      <ScoreTrendChart
        trend={quizMetrics.trend || []}
        avgScore={quizMetrics.avgScore}
        bestScore={quizMetrics.bestScore}
        activeSeconds={quizMetrics.activeSeconds}
      />

      {/* Topic Mastery (Strong vs Weak) */}
      <TopicAnalysis
        topicAnalysis={topicAnalysis}
      />

      {/* 2-Column Grid: Flashcards Retention & Study Plan Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FlashcardMastery
          flashcardMetrics={flashcardMetrics}
        />

        <StudyPlanProgress
          planProgress={planProgress}
          taskMetrics={taskMetrics}
        />
      </div>
    </div>
  );
}
