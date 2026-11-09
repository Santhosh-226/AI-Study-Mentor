import { supabase } from '@/lib/supabase';

/**
 * Paginates through quiz responses in standard 1000-row chunks up to MAX_ROWS (10,000).
 * Prevents arbitrary truncation of historical topic accuracy.
 */
async function fetchAllQuizResponses() {
  const PAGE_SIZE = 1000;
  const MAX_RESPONSES = 10000;
  const allRows = [];
  let from = 0;

  while (from < MAX_RESPONSES) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('quiz_responses')
      .select('attempt_id, question_id, is_correct, selected_answer, created_at, quiz_questions!quiz_responses_question_id_fkey(id, question, quiz_id)')
      .not('selected_answer', 'is', null)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to load quiz responses: ${error.message}`);
    }

    if (!data || data.length === 0) break;
    allRows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return allRows;
}

/**
 * Fetches all real user study data in parallel for progress and analytics.
 * Queries are scoped to the authenticated user via Supabase RLS.
 */
export async function fetchProgressData() {
  const [attemptsRes, responses, tasksRes, plansRes, decksRes, flashcardsRes] = await Promise.all([
    supabase
      .from('quiz_attempts')
      .select('id, quiz_id, mode, score, correct_count, total_questions, time_spent_seconds, timed_out, completed_at, created_at, quizzes(id, title, difficulty, subject_id, subjects!quizzes_subject_id_fkey(id, name, color))')
      .eq('status', 'completed')
      .order('completed_at', { ascending: false }),

    fetchAllQuizResponses(),

    supabase
      .from('study_tasks')
      .select('id, plan_id, subject_id, title, duration_minutes, is_completed, completed_at, scheduled_date, created_at, subjects!study_tasks_subject_id_fkey(name, color)')
      .order('created_at', { ascending: false }),

    supabase
      .from('study_plans')
      .select('id, title, subject_id, exam_date, available_hours_per_week, created_at, subjects!study_plans_subject_id_fkey(name, color)')
      .order('created_at', { ascending: false }),

    supabase
      .from('flashcard_decks')
      .select('id, title, topic, source, card_count, created_at, subjects!flashcard_decks_subject_id_fkey(name, color)')
      .order('created_at', { ascending: false }),

    supabase
      .from('flashcards')
      .select('id, deck_id, status, review_count, last_reviewed_at, created_at'),
  ]);

  if (attemptsRes.error) throw new Error(`Failed to load quiz attempts: ${attemptsRes.error.message}`);
  if (tasksRes.error) throw new Error(`Failed to load study tasks: ${tasksRes.error.message}`);
  if (plansRes.error) throw new Error(`Failed to load study plans: ${plansRes.error.message}`);
  if (decksRes.error) throw new Error(`Failed to load flashcard decks: ${decksRes.error.message}`);
  if (flashcardsRes.error) throw new Error(`Failed to load flashcards: ${flashcardsRes.error.message}`);

  return {
    attempts: attemptsRes.data ?? [],
    responses: responses ?? [],
    tasks: tasksRes.data ?? [],
    plans: plansRes.data ?? [],
    decks: decksRes.data ?? [],
    flashcards: flashcardsRes.data ?? [],
  };
}
