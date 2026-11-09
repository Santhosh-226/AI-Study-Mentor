import { supabase } from '@/lib/supabase';
import { invokeEdgeFunction } from '@/services/edgeFunctions';

export async function generateQuiz(input) {
  const data = await invokeEdgeFunction('generate-quiz', { ...input, kind: 'quiz' });
  if (!Array.isArray(data?.questions) || data.questions.length === 0) {
    throw new Error('The AI response was incomplete. Please regenerate the quiz.');
  }
  return data.questions;
}

export async function saveQuiz({ title, subjectId, documentId, difficulty, generationSettings, questions }) {
  const { data: quiz, error } = await supabase
    .from('quizzes')
    .insert({
      title,
      subject_id: subjectId,
      document_id: documentId,
      quiz_type: 'mcq',
      difficulty,
      question_count: questions.length,
      generation_settings: generationSettings,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to save quiz: ${error.message}`);

  // Stagger created_at so questions keep the order the AI produced them in.
  const baseTime = Date.now();
  const rows = questions.map((q, i) => ({
    quiz_id: quiz.id,
    question_type: 'mcq',
    question: q.question,
    options: q.options,
    correct_answer: String(q.correct_index),
    explanation: q.explanation,
    created_at: new Date(baseTime + i).toISOString(),
  }));

  const { error: questionsError } = await supabase.from('quiz_questions').insert(rows);
  if (questionsError) {
    await supabase.from('quizzes').delete().eq('id', quiz.id);
    throw new Error(`Failed to save quiz questions: ${questionsError.message}`);
  }

  return quiz;
}

export async function fetchQuizzes() {
  const { data, error } = await supabase
    .from('quizzes')
    .select('*, subjects!quizzes_subject_id_fkey(name, color)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to load quizzes: ${error.message}`);
  return data;
}

export async function fetchQuizById(quizId) {
  const { data, error } = await supabase
    .from('quizzes')
    .select('*, subjects!quizzes_subject_id_fkey(name, color)')
    .eq('id', quizId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load the quiz: ${error.message}`);
  return data;
}

export async function deleteQuiz(quizId) {
  const { error } = await supabase.from('quizzes').delete().eq('id', quizId);
  if (error) throw new Error(`Failed to delete quiz: ${error.message}`);
}
