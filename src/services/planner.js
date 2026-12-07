import { supabase } from '@/lib/supabase';

// ── Subjects ──────────────────────────────────────────────

export async function fetchSubjects() {
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw new Error(`Failed to load subjects: ${error.message}`);
  return data;
}

export async function createSubject({ name, color = 'violet', examDate = null }) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error('You must be signed in.');
  const { data, error } = await supabase
    .from('subjects')
    .insert({ name, color, exam_date: examDate })
    .select()
    .single();
  if (error) throw new Error(`Failed to create subject: ${error.message}`);
  return data;
}

export async function updateSubject(id, updates) {
  const { data, error } = await supabase
    .from('subjects')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update subject: ${error.message}`);
  return data;
}

export async function deleteSubject(id) {
  const { error } = await supabase.from('subjects').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete subject: ${error.message}`);
}

// ── Study Plans ───────────────────────────────────────────

export async function fetchPlans() {
  const { data, error } = await supabase
    .from('study_plans')
    .select('*, subjects!study_plans_subject_id_fkey(name,color)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to load plans: ${error.message}`);
  return data;
}

export async function fetchPlan(planId) {
  const { data, error } = await supabase
    .from('study_plans')
    .select('*, subjects!study_plans_subject_id_fkey(name,color)')
    .eq('id', planId)
    .single();
  if (error) throw new Error(`Failed to load plan: ${error.message}`);
  return data;
}

export async function createPlan({ title, subjectId = null, examDate = null, hoursPerWeek = 10, aiGenerated = false, generationSettings = null }) {
  const { data, error } = await supabase
    .from('study_plans')
    .insert({
      title,
      subject_id: subjectId,
      exam_date: examDate,
      available_hours_per_week: hoursPerWeek,
      ai_generated: aiGenerated,
      generation_settings: generationSettings,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create plan: ${error.message}`);
  return data;
}

export async function updatePlan(id, updates) {
  const { data, error } = await supabase
    .from('study_plans')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update plan: ${error.message}`);
  return data;
}

export async function deletePlan(id) {
  const { error } = await supabase.from('study_plans').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete plan: ${error.message}`);
}

// ── Tasks ─────────────────────────────────────────────────

export async function fetchTasks(planId) {
  const { data, error } = await supabase
    .from('study_tasks')
    .select('*, subjects!study_tasks_subject_id_fkey(name,color)')
    .eq('plan_id', planId)
    .order('scheduled_date', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw new Error(`Failed to load tasks: ${error.message}`);
  return data;
}

export async function createTask({ planId, subjectId = null, title, description = null, scheduledDate = null, durationMinutes = 60 }) {
  const { data, error } = await supabase
    .from('study_tasks')
    .insert({
      plan_id: planId,
      subject_id: subjectId,
      title,
      description,
      scheduled_date: scheduledDate,
      duration_minutes: durationMinutes,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create task: ${error.message}`);
  return data;
}

export async function updateTask(id, updates) {
  const { data, error } = await supabase
    .from('study_tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update task: ${error.message}`);
  try {
    window.dispatchEvent(new CustomEvent('study-stats-updated'));
  } catch {}
  return data;
}

export async function toggleTaskComplete(task) {
  const newCompleted = !task.is_completed;
  const updates = {
    is_completed: newCompleted,
    completed_at: newCompleted ? new Date().toISOString() : null,
  };
  return updateTask(task.id, updates);
}

export async function deleteTask(id) {
  const { error } = await supabase.from('study_tasks').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete task: ${error.message}`);
}

export async function saveAISchedule(planId, tasks) {
  const rows = tasks.map((t) => ({
    plan_id: planId,
    subject_id: t.subject_id || null,
    title: t.title,
    description: t.description || null,
    scheduled_date: t.scheduled_date,
    duration_minutes: t.duration_minutes || 60,
  }));
  const { data, error } = await supabase
    .from('study_tasks')
    .insert(rows)
    .select();
  if (error) throw new Error(`Failed to save schedule: ${error.message}`);
  return data;
}

// ── AI Schedule Generation ────────────────────────────────

export async function generateAISchedule({ subjects, hoursPerDay, examDate, difficulty, topics }) {
  const { data, error } = await supabase.functions.invoke('study-planner', {
    body: { subjects, hoursPerDay, examDate, difficulty, topics },
  });

  if (error) {
    const message = typeof error === 'object' && error.context
      ? await error.context.text().then((t) => { try { return JSON.parse(t).error || t; } catch { return t; } }).catch(() => 'AI schedule generation failed.')
      : error.message || 'AI schedule generation failed.';
    throw new Error(message);
  }
  return data;
}
