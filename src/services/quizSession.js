import { supabase } from '@/lib/supabase';
import { invokeEdgeFunction } from '@/services/edgeFunctions';

const SESSION_FUNCTION = 'quiz-session';

export function startQuizAttempt(quizId, mode) {
  return invokeEdgeFunction(SESSION_FUNCTION, { action: 'start', quizId, mode });
}

export function loadQuizAttempt(attemptId) {
  return invokeEdgeFunction(SESSION_FUNCTION, { action: 'load', attemptId });
}

export function saveQuizAnswer({ attemptId, questionId, selectedIndex }) {
  return invokeEdgeFunction(SESSION_FUNCTION, { action: 'answer', attemptId, questionId, selectedIndex });
}

export function submitQuizAttempt(attemptId) {
  return invokeEdgeFunction(SESSION_FUNCTION, { action: 'submit', attemptId });
}

export function fetchQuizResults(attemptId) {
  return invokeEdgeFunction(SESSION_FUNCTION, { action: 'results', attemptId });
}

export async function fetchCompletedAttempts(quizId) {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('id, quiz_id, mode, score, correct_count, total_questions, time_spent_seconds, timed_out, completed_at')
    .eq('quiz_id', quizId)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false });
  if (error) throw new Error(`Failed to load attempts: ${error.message}`);
  return data ?? [];
}

export async function fetchHistory() {
  const [attemptsRes, responsesRes] = await Promise.all([
    supabase
      .from('quiz_attempts')
      .select('id, quiz_id, mode, score, correct_count, total_questions, time_spent_seconds, timed_out, completed_at, quizzes(title, subjects!quizzes_subject_id_fkey(name, color))')
      .eq('status', 'completed')
      .order('completed_at', { ascending: false }),
    supabase
      .from('quiz_responses')
      .select('attempt_id, question_id, is_correct, quiz_questions!quiz_responses_question_id_fkey(question)')
      .not('selected_answer', 'is', null)
      .order('created_at', { ascending: false })
      .limit(2000),
  ]);
  if (attemptsRes.error) throw new Error(`Failed to load history: ${attemptsRes.error.message}`);
  if (responsesRes.error) throw new Error(`Failed to load answer history: ${responsesRes.error.message}`);
  return { attempts: attemptsRes.data ?? [], responses: responsesRes.data ?? [] };
}
