function percent(correct, total) {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

export function buildAnalytics(attempts, responses) {
  const chronological = [...attempts].reverse();
  const scores = attempts.map((a) => a.score ?? 0);

  const attemptMeta = new Map(
    attempts.map((a) => [a.id, {
      quizTitle: a.quizzes?.title ?? 'Untitled quiz',
      subjectName: a.quizzes?.subjects?.name ?? 'No subject',
    }]),
  );

  const subjectTotals = new Map();
  const missedCounts = new Map();
  for (const response of responses) {
    const meta = attemptMeta.get(response.attempt_id);
    if (!meta) continue;
    const totals = subjectTotals.get(meta.subjectName) ?? { correct: 0, total: 0 };
    totals.total += 1;
    if (response.is_correct) totals.correct += 1;
    subjectTotals.set(meta.subjectName, totals);

    if (response.is_correct === false) {
      const text = response.quiz_questions?.question ?? 'Question no longer available';
      missedCounts.set(text, (missedCounts.get(text) ?? 0) + 1);
    }
  }

  return {
    completedCount: attempts.length,
    averageScore: scores.length ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length) : null,
    bestScore: scores.length ? Math.max(...scores) : null,
    latest: attempts[0] ?? null,
    changeSinceFirst: chronological.length >= 2
      ? chronological[chronological.length - 1].score - chronological[0].score
      : null,
    recent: chronological.slice(-10).map((a) => ({
      id: a.id,
      label: attemptMeta.get(a.id)?.quizTitle ?? 'Untitled quiz',
      score: a.score ?? 0,
    })),
    subjects: [...subjectTotals.entries()]
      .map(([name, t]) => ({ name, correct: t.correct, total: t.total, percent: percent(t.correct, t.total) }))
      .sort((a, b) => a.percent - b.percent),
    missed: [...missedCounts.entries()]
      .map(([question, count]) => ({ question, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  };
}
