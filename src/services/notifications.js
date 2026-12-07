import { supabase } from '@/lib/supabase';
import { calculateStreak, toLocalDateKey } from '@/features/progress/analyticsEngine';

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

export async function fetchNotifications(limit = 30) {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, title, message, type, is_read, related_route, dedup_key, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to load notifications: ${error.message}`);
  return data ?? [];
}

export async function createNotification({
  title,
  message,
  type = 'info',
  relatedRoute = null,
  dedupKey = null,
}) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) return null;

  const payload = {
    user_id: userData.user.id,
    title,
    message,
    type,
    related_route: relatedRoute,
    dedup_key: dedupKey,
  };

  const { data, error } = await supabase
    .from('notifications')
    .insert(payload)
    .select('id, title, message, type, is_read, related_route, dedup_key, created_at')
    .maybeSingle();

  // Ignore unique violation on dedup_key so duplicate notifications are never created
  if (error) {
    if (error.code === '23505') return null;
    throw new Error(`Failed to create notification: ${error.message}`);
  }
  return data;
}

export async function markNotificationRead(id) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);

  if (error) throw new Error(`Failed to mark notification as read: ${error.message}`);
}

export async function markAllNotificationsRead() {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('is_read', false);

  if (error) throw new Error(`Failed to mark all notifications as read: ${error.message}`);
}

export async function deleteNotification(id) {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`Failed to delete notification: ${error.message}`);
}

export async function clearAllNotifications() {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  if (error) throw new Error(`Failed to clear notifications: ${error.message}`);
}

export function subscribeToNotifications(userId, handlers) {
  if (!userId) return () => {};

  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        if (payload.eventType === 'INSERT' && handlers.onInsert) {
          handlers.onInsert(payload.new);
        } else if (payload.eventType === 'UPDATE' && handlers.onUpdate) {
          handlers.onUpdate(payload.new);
        } else if (payload.eventType === 'DELETE' && handlers.onDelete) {
          handlers.onDelete(payload.old);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Checks real user study data (overdue/due-today tasks, flashcards needing review,
 * and streak milestones) and creates deduplicated notifications.
 */
export async function syncStudyNotifications(userId) {
  if (!userId) return;
  const todayKey = toLocalDateKey(new Date());

  try {
    const [tasksRes, cardsRes, attemptsRes] = await Promise.all([
      supabase
        .from('study_tasks')
        .select('id, title, scheduled_date, is_completed, completed_at')
        .eq('user_id', userId),
      supabase
        .from('flashcards')
        .select('id, status, last_reviewed_at')
        .eq('user_id', userId),
      supabase
        .from('quiz_attempts')
        .select('id, completed_at, created_at')
        .eq('user_id', userId)
        .eq('status', 'completed'),
    ]);

    const tasks = tasksRes.data ?? [];
    const cards = cardsRes.data ?? [];
    const attempts = attemptsRes.data ?? [];

    // 1. Overdue and due-today tasks
    const incompleteTasks = tasks.filter((t) => !t.is_completed && t.scheduled_date);
    const overdueTasks = incompleteTasks.filter((t) => t.scheduled_date < todayKey);
    const dueTodayTasks = incompleteTasks.filter((t) => t.scheduled_date === todayKey);

    if (overdueTasks.length > 0) {
      await createNotification({
        title: `${overdueTasks.length} overdue study ${overdueTasks.length === 1 ? 'task' : 'tasks'}`,
        message: `"${overdueTasks[0].title}"${overdueTasks.length > 1 ? ` and ${overdueTasks.length - 1} more` : ''} past scheduled date.`,
        type: 'task',
        relatedRoute: '/app/planner',
        dedupKey: `tasks_overdue:${todayKey}`,
      });
    } else if (dueTodayTasks.length > 0) {
      await createNotification({
        title: `${dueTodayTasks.length} study ${dueTodayTasks.length === 1 ? 'task' : 'tasks'} due today`,
        message: `Stay on track: "${dueTodayTasks[0].title}"${dueTodayTasks.length > 1 ? ` + ${dueTodayTasks.length - 1} more` : ''}.`,
        type: 'task',
        relatedRoute: '/app/planner',
        dedupKey: `tasks_due:${todayKey}`,
      });
    }

    // 2. Flashcard review reminder
    const cardsToReview = cards.filter((c) => c.status === 'unseen' || c.status === 'revision');
    if (cardsToReview.length > 0) {
      await createNotification({
        title: 'Flashcards ready for review',
        message: `You have ${cardsToReview.length} ${cardsToReview.length === 1 ? 'card' : 'cards'} waiting for practice.`,
        type: 'flashcard',
        relatedRoute: '/app/practice',
        dedupKey: `flashcard_review:${todayKey}`,
      });
    }

    // 3. Study streak milestone
    const { currentStreak } = calculateStreak({ attempts, tasks, flashcards: cards });
    if (STREAK_MILESTONES.includes(currentStreak)) {
      await createNotification({
        title: `${currentStreak}-day study streak!`,
        message: `You have studied for ${currentStreak} consecutive days. Keep up the momentum!`,
        type: 'streak',
        relatedRoute: '/app/progress',
        dedupKey: `streak_milestone:${currentStreak}`,
      });
    }
  } catch {
    // Non-critical background sync; ignore errors silently
  }
}
