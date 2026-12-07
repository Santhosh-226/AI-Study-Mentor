/**
 * Pure functions for Progress and Analytics data processing.
 * Enforces zero mock data, distinct metrics separation, and consistent time filtering.
 */

export const TIME_RANGES = [
  { id: '7d', label: 'Last 7 Days', days: 7 },
  { id: '30d', label: 'Last 30 Days', days: 30 },
  { id: 'all', label: 'All Time', days: null },
];

export const MIN_TOPIC_QUESTIONS = 3;

/**
 * Extracts the user's local calendar date string (YYYY-MM-DD).
 * Avoids timezone off-by-one errors from UTC .toISOString().
 */
export function toLocalDateKey(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats seconds into human-readable duration (e.g., "1h 24m", "45s", or "0m").
 */
export function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '0m';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }
  if (mins > 0) {
    return `${mins}m`;
  }
  return `${secs}s`;
}

/**
 * Formats planned minutes into human-readable duration (e.g., "3h 30m" or "45m").
 */
export function formatMinutes(minutes) {
  if (!minutes || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }
  return `${mins}m`;
}

/**
 * Formats a date string (YYYY-MM-DD or ISO) into a clean display label (e.g. "Mon, Nov 9").
 */
export function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

/**
 * Filters raw data according to the selected time range ('7d', '30d', 'all').
 */
export function filterDataByTimeRange(raw, rangeId) {
  const rangeConfig = TIME_RANGES.find((r) => r.id === rangeId) || TIME_RANGES[1];
  if (!rangeConfig.days) {
    // All time
    return { ...raw, timeRange: rangeConfig };
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - rangeConfig.days);
  cutoff.setHours(0, 0, 0, 0);
  const cutoffMs = cutoff.getTime();

  const isAfterCutoff = (dateStr) => {
    if (!dateStr) return false;
    const t = Date.parse(dateStr);
    return !isNaN(t) && t >= cutoffMs;
  };

  const filteredAttempts = (raw.attempts || []).filter((a) => isAfterCutoff(a.completed_at || a.created_at));
  const attemptIdSet = new Set(filteredAttempts.map((a) => a.id));

  const filteredResponses = (raw.responses || []).filter((r) => attemptIdSet.has(r.attempt_id));

  // Completed study tasks completed within timeframe
  const filteredTasks = (raw.tasks || []).filter((t) => {
    if (t.is_completed && t.completed_at) {
      return isAfterCutoff(t.completed_at);
    }
    // Include scheduled tasks for the timeframe
    return isAfterCutoff(t.scheduled_date || t.created_at);
  });

  // Flashcards reviewed within timeframe
  const filteredFlashcards = (raw.flashcards || []).filter((f) => isAfterCutoff(f.last_reviewed_at || f.created_at));

  return {
    ...raw,
    attempts: filteredAttempts,
    responses: filteredResponses,
    tasks: filteredTasks,
    flashcards: filteredFlashcards,
    timeRange: rangeConfig,
  };
}

/**
 * Calculates current and longest study streak in calendar days.
 * An active day has >= 1 completed quiz, completed task, or flashcard review in local time.
 */
export function calculateStreak(raw) {
  const dateSet = new Set();

  for (const a of raw.attempts || []) {
    const d = toLocalDateKey(a.completed_at || a.created_at);
    if (d) dateSet.add(d);
  }
  for (const t of raw.tasks || []) {
    if (t.is_completed && t.completed_at) {
      const d = toLocalDateKey(t.completed_at);
      if (d) dateSet.add(d);
    }
  }
  for (const f of raw.flashcards || []) {
    if (f.last_reviewed_at) {
      const d = toLocalDateKey(f.last_reviewed_at);
      if (d) dateSet.add(d);
    }
  }
  for (const act of raw.activities || []) {
    const d = toLocalDateKey(act.created_at);
    if (d) dateSet.add(d);
  }

  const sortedDates = [...dateSet].sort().reverse();
  if (sortedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDaysCount: 0 };
  }

  const now = new Date();
  const todayStr = toLocalDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toLocalDateKey(yesterday);

  let currentStreak = 0;
  let checkDate = null;

  // If today has activity, count backward from today
  if (sortedDates[0] === todayStr) {
    checkDate = new Date();
  } else if (sortedDates[0] === yesterdayStr) {
    // If today has no activity yet, streak stays alive from yesterday
    checkDate = new Date(Date.now() - 86400000);
  } else {
    // Streak broken
    checkDate = null;
  }

  if (checkDate) {
    for (const d of sortedDates) {
      const targetStr = toLocalDateKey(checkDate);
      if (d === targetStr) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (d < targetStr) {
        break;
      }
    }
  }

  // Calculate longest historical streak
  let longestStreak = 0;
  let running = 0;
  let prevDate = null;

  for (const dateStr of [...sortedDates].reverse()) {
    const curDate = new Date(dateStr);
    if (!prevDate) {
      running = 1;
    } else {
      const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / 86400000);
      if (diffDays === 1) {
        running++;
      } else if (diffDays > 1) {
        running = 1;
      }
    }
    if (running > longestStreak) longestStreak = running;
    prevDate = curDate;
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    activeDaysCount: sortedDates.length,
  };
}

/**
 * Builds day-by-day activity data for the selected range.
 * Avoids double counting and accurately labels individual cards reviewed.
 */
export function buildDailyActivity(filteredData, daysCount = 7) {
  const numDays = daysCount || 14;
  const daysMap = new Map();

  // Prepopulate last N calendar days using local dates
  const now = new Date();
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateKey = toLocalDateKey(d);
    daysMap.set(dateKey, {
      date: dateKey,
      label: d.toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric' }),
      quizCount: 0,
      quizSeconds: 0,
      taskCount: 0,
      taskMinutes: 0,
      cardCount: 0, // accurately counts individual cards reviewed, NOT sessions
      totalEvents: 0,
    });
  }

  // Bucket quiz completions
  for (const a of filteredData.attempts || []) {
    const dateKey = toLocalDateKey(a.completed_at || a.created_at);
    if (dateKey && daysMap.has(dateKey)) {
      const day = daysMap.get(dateKey);
      day.quizCount += 1;
      day.quizSeconds += a.time_spent_seconds || 0;
      day.totalEvents += 1;
    }
  }

  // Bucket completed study tasks
  for (const t of filteredData.tasks || []) {
    if (t.is_completed && t.completed_at) {
      const dateKey = toLocalDateKey(t.completed_at);
      if (dateKey && daysMap.has(dateKey)) {
        const day = daysMap.get(dateKey);
        day.taskCount += 1;
        day.taskMinutes += t.duration_minutes || 0;
        day.totalEvents += 1;
      }
    }
  }

  // Bucket flashcards reviewed (individual cards)
  for (const f of filteredData.flashcards || []) {
    if (f.last_reviewed_at) {
      const dateKey = toLocalDateKey(f.last_reviewed_at);
      if (dateKey && daysMap.has(dateKey)) {
        const day = daysMap.get(dateKey);
        day.cardCount += 1;
        day.totalEvents += 1;
      }
    }
  }

  return [...daysMap.values()];
}

/**
 * Aggregates questions answered by topic/subject.
 * Mandates MIN_TOPIC_QUESTIONS (3) threshold before classifying as Strong or Weak.
 */
export function analyzeTopics(attempts, responses) {
  const attemptQuizMap = new Map();
  for (const a of attempts || []) {
    attemptQuizMap.set(a.id, {
      quizTitle: a.quizzes?.title || 'General Quiz',
      subjectName: a.quizzes?.subjects?.name || 'Unassigned',
      subjectColor: a.quizzes?.subjects?.color || 'violet',
    });
  }

  const topicTotals = new Map();

  for (const r of responses || []) {
    const meta = attemptQuizMap.get(r.attempt_id);
    if (!meta) continue;

    const topicKey = meta.quizTitle;
    const existing = topicTotals.get(topicKey) || {
      topic: topicKey,
      subjectName: meta.subjectName,
      subjectColor: meta.subjectColor,
      totalAnswered: 0,
      correctAnswered: 0,
    };

    existing.totalAnswered += 1;
    if (r.is_correct) existing.correctAnswered += 1;
    topicTotals.set(topicKey, existing);
  }

  const strongTopics = [];
  const moderateTopics = [];
  const needsFocusTopics = [];
  const insufficientDataTopics = [];

  for (const t of topicTotals.values()) {
    const accuracy = Math.round((t.correctAnswered / t.totalAnswered) * 100);
    const item = { ...t, accuracy };

    if (t.totalAnswered < MIN_TOPIC_QUESTIONS) {
      insufficientDataTopics.push(item);
    } else if (accuracy >= 75) {
      strongTopics.push(item);
    } else if (accuracy >= 60) {
      moderateTopics.push(item);
    } else {
      needsFocusTopics.push(item);
    }
  }

  strongTopics.sort((a, b) => b.accuracy - a.accuracy);
  moderateTopics.sort((a, b) => b.accuracy - a.accuracy);
  needsFocusTopics.sort((a, b) => a.accuracy - b.accuracy);
  insufficientDataTopics.sort((a, b) => b.totalAnswered - a.totalAnswered);

  return {
    strongTopics,
    moderateTopics,
    needsFocusTopics,
    insufficientDataTopics,
    totalTopicsTracked: topicTotals.size,
  };
}

/**
 * Computes consolidated analytics for ProgressPage.
 */
export function computeProgressAnalytics(raw, timeRangeId = '30d') {
  const filtered = filterDataByTimeRange(raw || {}, timeRangeId);
  const streak = calculateStreak(raw || {}); // streak reflects historical habit

  // 1. Quiz metrics (separated, not blended with flashcards)
  const scores = (filtered.attempts || []).map((a) => a.score).filter((s) => s != null);
  const avgQuizScore = scores.length > 0
    ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
    : null;
  const bestQuizScore = scores.length > 0 ? Math.max(...scores) : null;
  const activeQuizSeconds = (filtered.attempts || []).reduce((sum, a) => sum + (a.time_spent_seconds || 0), 0);

  // Chronological score trend (up to 15 attempts in range)
  const recentTrend = [...(filtered.attempts || [])]
    .sort((a, b) => Date.parse(a.completed_at || a.created_at) - Date.parse(b.completed_at || b.created_at))
    .slice(-15)
    .map((a) => ({
      id: a.id,
      title: a.quizzes?.title || 'Quiz',
      score: a.score ?? 0,
      mode: a.mode || 'practice',
      completedAt: a.completed_at,
    }));

  // 2. Study Task metrics (planned duration, clearly distinguished)
  const totalTasks = (filtered.tasks || []).length;
  const completedTasks = (filtered.tasks || []).filter((t) => t.is_completed).length;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const completedTaskPlannedMinutes = (filtered.tasks || [])
    .filter((t) => t.is_completed)
    .reduce((sum, t) => sum + (t.duration_minutes || 0), 0);

  // 3. Flashcards retention metrics (separated)
  const totalCards = (filtered.flashcards || []).length;
  const knownCards = (filtered.flashcards || []).filter((f) => f.status === 'known').length;
  const revisionCards = (filtered.flashcards || []).filter((f) => f.status === 'revision').length;
  const unseenCards = (filtered.flashcards || []).filter((f) => f.status === 'unseen' || !f.status).length;
  const flashcardRetentionRate = totalCards > 0 ? Math.round((knownCards / totalCards) * 100) : null;
  const totalReviews = (filtered.flashcards || []).reduce((sum, f) => sum + (f.review_count || 0), 0);

  // 4. Daily Activity timeline
  const daysForChart = filtered.timeRange.days || 14;
  const dailyActivity = buildDailyActivity(filtered, daysForChart);

  // 5. Topic analysis with >= 3 questions constraint
  const topicAnalysis = analyzeTopics(filtered.attempts, filtered.responses);

  // 6. Active Study Plans progress
  const planProgress = (raw.plans || []).map((plan) => {
    const planTasks = (raw.tasks || []).filter((t) => t.plan_id === plan.id);
    const total = planTasks.length;
    const completed = planTasks.filter((t) => t.is_completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    let daysUntilExam = null;
    if (plan.exam_date) {
      const diff = Math.ceil((new Date(plan.exam_date).getTime() - Date.now()) / 86400000);
      daysUntilExam = diff >= 0 ? diff : 0;
    }

    return {
      id: plan.id,
      title: plan.title,
      subjectName: plan.subjects?.name || 'General',
      subjectColor: plan.subjects?.color || 'violet',
      totalTasks: total,
      completedTasks: completed,
      percent,
      examDate: plan.exam_date,
      daysUntilExam,
    };
  });

  return {
    timeRange: filtered.timeRange,
    streak,
    quizMetrics: {
      completedCount: (filtered.attempts || []).length,
      avgScore: avgQuizScore,
      bestScore: bestQuizScore,
      activeSeconds: activeQuizSeconds,
      formattedTime: formatDuration(activeQuizSeconds),
      trend: recentTrend,
    },
    taskMetrics: {
      total: totalTasks,
      completed: completedTasks,
      completionRate: taskCompletionRate,
      plannedMinutes: completedTaskPlannedMinutes,
      formattedPlannedTime: formatMinutes(completedTaskPlannedMinutes),
    },
    flashcardMetrics: {
      totalCards,
      knownCards,
      revisionCards,
      unseenCards,
      retentionRate: flashcardRetentionRate,
      totalReviews,
    },
    dailyActivity,
    topicAnalysis,
    planProgress,
  };
}
