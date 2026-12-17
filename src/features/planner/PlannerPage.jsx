import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays, Plus, Trash2, CheckCircle2, Circle, Clock, X,
  Loader2, Sparkles, ChevronLeft, ChevronRight, BookOpen,
  AlertCircle, Calendar, Target, Zap, Edit3, RefreshCw,
} from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/shared/EmptyState';
import ModalShell from '@/components/ui/ModalShell';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchSubjects, createSubject, deleteSubject,
  fetchPlans, createPlan, deletePlan, updatePlan,
  fetchTasks, createTask, updateTask, toggleTaskComplete, deleteTask,
  saveAISchedule, generateAISchedule,
} from '@/services/planner';

const SUBJECT_COLORS = ['violet', 'blue', 'emerald', 'amber', 'rose', 'cyan', 'indigo', 'orange'];

const colorClasses = {
  violet: 'bg-violet-500',
  blue: 'bg-blue-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  cyan: 'bg-cyan-500',
  indigo: 'bg-indigo-500',
  orange: 'bg-orange-500',
};

const colorText = {
  violet: 'text-violet-600 dark:text-violet-400',
  blue: 'text-blue-600 dark:text-blue-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
  orange: 'text-orange-600 dark:text-orange-400',
};

const difficultyLevels = ['easy', 'moderate', 'hard', 'intensive'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function formatDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatDuration(minutes) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function getWeekDays(offset = 0) {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay() + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function PlannerPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState([]);
  const [plans, setPlans] = useState([]);
  const [activePlanId, setActivePlanId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // ── Data Loading ──────────────────────────────────────

  const loadSubjects = useCallback(async () => {
    try {
      const data = await fetchSubjects();
      setSubjects(data);
    } catch (err) { /* handled silently on initial load */ }
  }, []);

  const loadPlans = useCallback(async () => {
    try {
      const data = await fetchPlans();
      setPlans(data);
      if (data.length > 0 && !activePlanId) {
        setActivePlanId(data[0].id);
      }
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    } finally {
      setLoading(false);
    }
  }, [toast, activePlanId]);

  const loadTasks = useCallback(async (planId) => {
    if (!planId) { setTasks([]); return; }
    setTasksLoading(true);
    try {
      const data = await fetchTasks(planId);
      setTasks(data);
    } catch (err) {
      toast({ title: 'Error', message: err.message, tone: 'error' });
    } finally {
      setTasksLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSubjects();
    loadPlans();
  }, [loadSubjects, loadPlans]);

  useEffect(() => {
    if (activePlanId) loadTasks(activePlanId);
    else setTasks([]);
  }, [activePlanId, loadTasks]);

  // ── Derived Data ───────────────────────────────────────

  const activePlan = useMemo(() => plans.find((p) => p.id === activePlanId), [plans, activePlanId]);
  const weekDays = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const todayTasks = useMemo(() => tasks.filter((t) => t.scheduled_date === todayStr()), [tasks]);
  const completedToday = todayTasks.filter((t) => t.is_completed).length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.is_completed).length;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const tasksByDay = useMemo(() => {
    const map = {};
    for (const day of weekDays) {
      map[day] = tasks.filter((t) => t.scheduled_date === day);
    }
    return map;
  }, [tasks, weekDays]);

  const dailyHours = useMemo(() => {
    const map = {};
    for (const [day, dayTasks] of Object.entries(tasksByDay)) {
      map[day] = dayTasks.reduce((sum, t) => sum + (t.duration_minutes || 0), 0) / 60;
    }
    return map;
  }, [tasksByDay]);

  // ── Task Actions ───────────────────────────────────────

  const handleToggleTask = useCallback(async (task) => {
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t));
    try {
      await toggleTaskComplete(task);
    } catch (err) {
      setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, is_completed: task.is_completed } : t));
      toast({ title: 'Error', message: err.message, tone: 'error' });
    }
  }, [toast]);

  const handleDeleteTask = useCallback(async (taskId) => {
    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      toast({ title: 'Task deleted', tone: 'success' });
    } catch (err) {
      toast({ title: 'Delete failed', message: err.message, tone: 'error' });
    }
  }, [toast]);

  const handleSaveTask = useCallback(async (taskData) => {
    try {
      if (editingTask) {
        const updated = await updateTask(editingTask.id, taskData);
        setTasks((prev) => prev.map((t) => t.id === editingTask.id ? updated : t));
        toast({ title: 'Task updated', tone: 'success' });
      } else {
        const created = await createTask({ ...taskData, planId: activePlanId });
        setTasks((prev) => [...prev, created]);
        toast({ title: 'Task added', tone: 'success' });
      }
      setShowTaskModal(false);
      setEditingTask(null);
    } catch (err) {
      toast({ title: 'Save failed', message: err.message, tone: 'error' });
    }
  }, [editingTask, activePlanId, toast]);

  // ── Subject Actions ────────────────────────────────────

  const handleCreateSubject = useCallback(async (subjectData) => {
    try {
      const created = await createSubject(subjectData);
      setSubjects((prev) => [...prev, created]);
      toast({ title: 'Subject added', tone: 'success' });
      setShowSubjectModal(false);
    } catch (err) {
      toast({ title: 'Failed', message: err.message, tone: 'error' });
    }
  }, [toast]);

  const handleDeleteSubject = useCallback(async (subjectId) => {
    try {
      await deleteSubject(subjectId);
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      toast({ title: 'Subject removed', tone: 'success' });
    } catch (err) {
      toast({ title: 'Delete failed', message: err.message, tone: 'error' });
    }
  }, [toast]);

  // ── Plan Actions ───────────────────────────────────────

  const handleCreatePlan = useCallback(async (planData) => {
    try {
      const created = await createPlan(planData);
      setPlans((prev) => [created, ...prev]);
      setActivePlanId(created.id);
      toast({ title: 'Plan created', tone: 'success' });
      setShowPlanModal(false);
    } catch (err) {
      toast({ title: 'Failed', message: err.message, tone: 'error' });
    }
  }, [toast]);

  const handleDeletePlan = useCallback(async (planId) => {
    const plan = plans.find((p) => p.id === planId);
    if (!confirm(`Delete "${plan?.title}"? This removes all its tasks.`)) return;
    try {
      await deletePlan(planId);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      if (activePlanId === planId) {
        const remaining = plans.filter((p) => p.id !== planId);
        setActivePlanId(remaining.length > 0 ? remaining[0].id : null);
      }
      toast({ title: 'Plan deleted', tone: 'success' });
    } catch (err) {
      toast({ title: 'Delete failed', message: err.message, tone: 'error' });
    }
  }, [plans, activePlanId, toast]);

  // ── AI Schedule ────────────────────────────────────────

  const handleAISchedule = useCallback(async (aiData) => {
    const plan = await createPlan({
      title: aiData.planTitle,
      examDate: aiData.examDate,
      hoursPerWeek: aiData.hoursPerDay * 7,
      aiGenerated: aiData.aiGenerated,
      generationSettings: aiData.generationSettings,
    });
    try {
      await saveAISchedule(plan.id, aiData.tasks);
    } catch (err) {
      await deletePlan(plan.id).catch(() => {});
      throw err;
    }
    setShowAIModal(false);
    setPlans((prev) => [plan, ...prev]);
    setActivePlanId(plan.id);
    await loadTasks(plan.id);
    toast({
      title: aiData.aiGenerated ? 'AI schedule saved' : 'Basic schedule saved',
      message: `${aiData.tasks.length} tasks added to "${plan.title}".`,
      tone: aiData.aiGenerated ? 'success' : 'warning',
    });
  }, [toast, loadTasks]);


  // ── Render ─────────────────────────────────────────────

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Study Planner</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Organize your study schedule and let AI build the perfect plan.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={() => setShowSubjectModal(true)}>
            <Plus className="h-4 w-4" /> Subject
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowPlanModal(true)}>
            <Plus className="h-4 w-4" /> Plan
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowAIModal(true)}>
            <Sparkles className="h-4 w-4" /> AI Schedule
          </Button>
        </div>
      </div>

      {/* Progress Overview */}
      {activePlan && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ProgressCard
            icon={Target}
            label="Today's Progress"
            value={`${completedToday}/${todayTasks.length}`}
            sub={todayTasks.length > 0 ? `${Math.round((completedToday / todayTasks.length) * 100)}% done` : 'No tasks today'}
            color="accent"
          />
          <ProgressCard
            icon={CheckCircle2}
            label="Overall Progress"
            value={`${progressPct}%`}
            sub={`${completedTasks}/${totalTasks} tasks complete`}
            color="emerald"
          />
          <ProgressCard
            icon={Clock}
            label="This Week"
            value={`${Object.values(dailyHours).reduce((a, b) => a + b, 0).toFixed(1)}h`}
            sub="total study time"
            color="blue"
          />
        </div>
      )}

      {/* Plan Selector */}
      {plans.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {plans.map((plan) => (
            <button
              key={plan.id}
              onClick={() => setActivePlanId(plan.id)}
              className={`group inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                plan.id === activePlanId
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] shadow-md'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-navy-800 dark:text-slate-200 dark:border-navy-700 dark:hover:bg-navy-700'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              <span className="max-w-[180px] truncate">{plan.title}</span>
              {plan.ai_generated && <Sparkles className="h-3.5 w-3.5 opacity-70" />}
              {plan.generation_settings?.source === 'fallback' && (
                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Basic</span>
              )}
              <span
                onClick={(e) => { e.stopPropagation(); handleDeletePlan(plan.id); }}
                className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity hover:text-rose-300"
                role="button"
                aria-label="Delete plan"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Today's Tasks */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="h-5 w-5 text-[var(--accent)]" />
            Today's Tasks
          </h2>
          {activePlan && (
            <button
              onClick={() => { setEditingTask(null); setShowTaskModal(true); }}
              className="text-sm font-medium text-[var(--accent)] hover:underline"
            >
              + Add task
            </button>
          )}
        </div>
        {todayTasks.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">No tasks scheduled for today. Enjoy your break or add one!</p>
        ) : (
          <div className="space-y-2">
            <AnimatePresence>
              {todayTasks.map((task, i) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  index={i}
                  onToggle={handleToggleTask}
                  onEdit={(t) => { setEditingTask(t); setShowTaskModal(true); }}
                  onDelete={handleDeleteTask}
                  subjects={subjects}
                  compact
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Weekly Calendar */}
      {activePlan ? (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 dark:text-white">Weekly Schedule</h2>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setWeekOffset((w) => w - 1)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                aria-label="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2">
                {weekOffset === 0 ? 'This Week' : weekOffset === -1 ? 'Last Week' : weekOffset === 1 ? 'Next Week' : `${weekOffset > 0 ? '+' : ''}${weekOffset}w`}
              </span>
              <button
                onClick={() => setWeekOffset((w) => w + 1)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                aria-label="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
            {weekDays.map((day) => {
              const dayTasks = tasksByDay[day] || [];
              const isToday = day === todayStr();
              const hours = dailyHours[day] || 0;
              const dayName = new Date(day + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short' });
              const dayNum = new Date(day + 'T00:00:00').getDate();

              return (
                <div
                  key={day}
                  className={`rounded-xl border p-3 min-h-[120px] transition-colors ${
                    isToday
                      ? 'border-[var(--accent)] bg-[var(--accent-light)] dark:bg-[var(--accent-muted)]'
                      : 'border-slate-200 dark:border-navy-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{dayName}</p>
                      <p className={`text-lg font-bold ${isToday ? 'text-[var(--accent)]' : 'text-slate-700 dark:text-slate-200'}`}>{dayNum}</p>
                    </div>
                    {hours > 0 && (
                      <span className="text-[10px] font-medium text-slate-400">{hours.toFixed(1)}h</span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {dayTasks.slice(0, 4).map((task) => {
                      const subj = subjects.find((s) => s.id === task.subject_id);
                      const color = subj?.color || 'violet';
                      return (
                        <div
                          key={task.id}
                          className={`rounded-lg px-2 py-1.5 text-xs cursor-pointer transition-all hover:scale-[1.02] ${
                            task.is_completed
                              ? 'bg-slate-100 dark:bg-navy-800 opacity-60'
                              : 'bg-white dark:bg-navy-800/50'
                          } border-l-2`}
                          style={{ borderLeftColor: getComputedStyle(document.documentElement).getPropertyValue('--tw-color-' + color) || '#8b5cf6' }}
                          onClick={() => { setEditingTask(task); setShowTaskModal(true); }}
                        >
                          <div className="flex items-center gap-1">
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${colorClasses[color] || colorClasses.violet}`} />
                            <span className={`truncate font-medium ${task.is_completed ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}>
                              {task.title}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">{formatDuration(task.duration_minutes)}</p>
                        </div>
                      );
                    })}
                    {dayTasks.length > 4 && (
                      <p className="text-[10px] text-slate-400 text-center">+{dayTasks.length - 4} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={CalendarDays}
            title="No study plans yet"
            message="Create a plan manually or let AI generate a smart study schedule based on your subjects and exam dates."
          />
        </div>
      )}

      {/* All Tasks List */}
      {activePlan && tasks.length > 0 && (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-4">All Tasks</h2>
          <div className="space-y-2">
            <AnimatePresence>
              {tasks.map((task, i) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  index={i}
                  onToggle={handleToggleTask}
                  onEdit={(t) => { setEditingTask(t); setShowTaskModal(true); }}
                  onDelete={handleDeleteTask}
                  subjects={subjects}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Subjects Section */}
      <div className="card p-6">
        <h2 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[var(--accent)]" />
          Subjects
        </h2>
        {subjects.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No subjects yet. Add one to get started.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {subjects.map((subj) => (
              <div key={subj.id} className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-navy-700 px-4 py-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${colorClasses[subj.color] || colorClasses.violet}`} />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{subj.name}</span>
                {subj.exam_date && (
                  <Badge tone="warning" className="text-[10px] py-0">Exam {formatDate(subj.exam_date)}</Badge>
                )}
                <button
                  onClick={() => handleDeleteSubject(subj.id)}
                  className="ml-1 text-slate-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                  aria-label="Delete subject"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Modals ──────────────────────────────────────── */}

      <AnimatePresence>
        {showSubjectModal && (
          <SubjectModal
            onClose={() => setShowSubjectModal(false)}
            onSave={handleCreateSubject}
          />
        )}
        {showPlanModal && (
          <PlanModal
            onClose={() => setShowPlanModal(false)}
            onSave={handleCreatePlan}
            subjects={subjects}
          />
        )}
        {showAIModal && (
          <AIModal
            onClose={() => setShowAIModal(false)}
            onGenerate={handleAISchedule}
            subjects={subjects}
          />
        )}
        {showTaskModal && (
          <TaskModal
            task={editingTask}
            onClose={() => { setShowTaskModal(false); setEditingTask(null); }}
            onSave={handleSaveTask}
            subjects={subjects}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Components ──────────────────────────────────────────

function ProgressCard({ icon: Icon, label, value, sub, color }) {
  const colors = {
     accent: 'bg-[var(--accent-light)] dark:bg-[var(--accent-muted)] text-[var(--accent)]',
     emerald: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
     blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  };
  return (
    <div className="card p-5">
      <div className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
          <p className="text-xs text-slate-400">{sub}</p>
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task, index, onToggle, onEdit, onDelete, subjects, compact }) {
  const subj = subjects.find((s) => s.id === task.subject_id);
  const color = subj?.color || 'violet';
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.2, delay: index * 0.02 }}
      className="group flex items-center gap-3 rounded-xl border border-slate-200 dark:border-navy-800 p-3 hover:border-[var(--accent)] transition-colors"
    >
      <button onClick={() => onToggle(task)} className="shrink-0 transition-transform hover:scale-110" aria-label="Toggle complete">
        {task.is_completed
          ? <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          : <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600" />}
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${colorClasses[color] || colorClasses.violet}`} />
          <span className={`text-sm font-medium truncate ${task.is_completed ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}>
            {task.title}
          </span>
        </div>
        {!compact && task.description && (
          <p className="text-xs text-slate-400 mt-0.5 truncate">{task.description}</p>
        )}
        <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
          {task.scheduled_date && <span>{formatDate(task.scheduled_date)}</span>}
          <span>{formatDuration(task.duration_minutes)}</span>
          {subj && <span className={colorText[color] || colorText.violet}>{subj.name}</span>}
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onEdit(task)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[var(--accent)] dark:hover:bg-navy-800" aria-label="Edit task">
          <Edit3 className="h-4 w-4" />
        </button>
        <button onClick={() => onDelete(task.id)} className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20" aria-label="Delete task">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}

// ── Modal: Subject ───────────────────────────────────────

function SubjectModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('violet');
  const [examDate, setExamDate] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), color, examDate: examDate || null });
  };

  return (
    <ModalShell title="Add Subject" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Subject Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Calculus, Biology..." autoFocus required />
        </div>
        <div>
          <label className="label">Color</label>
          <div className="flex gap-2 flex-wrap">
            {SUBJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-8 w-8 rounded-lg transition-all ${colorClasses[c]} ${color === c ? 'ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-navy-900 scale-110' : 'opacity-60 hover:opacity-100'}`}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>
        <div>
          <label className="label">Exam Date (optional)</label>
          <input type="date" className="input" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="submit" size="md" className="flex-1">Add Subject</Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </ModalShell>
  );
}

// ── Modal: Plan ──────────────────────────────────────────

function PlanModal({ onClose, onSave, subjects }) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examDate, setExamDate] = useState('');
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ title: title.trim(), subjectId: subjectId || null, examDate: examDate || null, hoursPerWeek: parseInt(hoursPerWeek) || 10 });
  };

  return (
    <ModalShell title="Create Study Plan" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Plan Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Final Exam Prep" autoFocus required />
        </div>
        <div>
          <label className="label">Subject (optional)</label>
          <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">No specific subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Exam Date</label>
            <input type="date" className="input" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Hours / Week</label>
            <input type="number" min="1" max="80" className="input" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(e.target.value)} />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="submit" size="md" className="flex-1">Create Plan</Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </ModalShell>
  );
}

// ── Modal: AI Schedule ────────────────────────────────────

function AIModal({ onClose, onGenerate, subjects }) {
  const [phase, setPhase] = useState('input');
  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [examDate, setExamDate] = useState('');
  const [difficulty, setDifficulty] = useState('moderate');
  const [topics, setTopics] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState(() =>
    subjects.map((s) => s.id)
  );
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [draftTasks, setDraftTasks] = useState([]);
  const [planTitle, setPlanTitle] = useState('');
  const [isFallback, setIsFallback] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleSubject = (id) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const canGenerate = subjects.length > 0 && selectedSubjectIds.length > 0 && !generating;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!canGenerate) return;
    setGenerating(true);
    setGenError('');
    const selectedSubjects = subjects.filter((s) => selectedSubjectIds.includes(s.id));
    try {
      const result = await generateAISchedule({
        subjects: selectedSubjects.map((s) => ({ name: s.name, color: s.color, id: s.id })),
        hoursPerDay: parseInt(hoursPerDay) || 3,
        examDate: examDate || null,
        difficulty,
        topics: topics.trim() || null,
      });

      const tasks = (result.tasks || []).map((t) => {
        const subj = selectedSubjects.find((s) => s.name === t.subject_name);
        return {
          ...t,
          subject_id: subj?.id || t.subject_id || null,
          subject_name: t.subject_name || subj?.name || null,
        };
      });

      setDraftTasks(tasks);
      setPlanTitle(result.plan_title || 'AI Study Plan');
      setIsFallback(!!result.fallback);
      setPhase('review');
    } catch (err) {
      setGenError(err.message || 'Failed to generate schedule. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const updateDraftTask = (idx, updates) => {
    setDraftTasks((prev) => prev.map((t, i) => (i === idx ? { ...t, ...updates } : t)));
  };

  const removeDraftTask = (idx) => {
    setDraftTasks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmSave = async () => {
    if (draftTasks.length === 0) return;
    const invalid = draftTasks.find((t) => !t.title?.trim() || !DATE_PATTERN.test(t.scheduled_date ?? ''));
    if (invalid) {
      setGenError('Every task needs a title and a valid date before saving.');
      return;
    }
    setSaving(true);
    setGenError('');
    try {
      await onGenerate({
        planTitle: planTitle.trim() || 'AI Study Plan',
        examDate: examDate || null,
        hoursPerDay: parseInt(hoursPerDay) || 3,
        tasks: draftTasks.map((t) => ({ ...t, title: t.title.trim() })),
        aiGenerated: !isFallback,
        generationSettings: {
          source: isFallback ? 'fallback' : 'ai',
          difficulty,
          topics: topics.trim() || null,
          subjects: subjects.filter((s) => selectedSubjectIds.includes(s.id)).map((s) => s.name),
        },
      });
    } catch (err) {
      setGenError(err.message || 'Failed to save schedule. Your draft is still here, so you can try again.');
    } finally {
      setSaving(false);
    }
  };


  const handleRegenerate = () => {
    setPhase('input');
    setDraftTasks([]);
    setGenError('');
  };

  // ── Review Phase ─────────────────────────────────────
  if (phase === 'review') {
    return (
      <ModalShell title="Review AI Schedule" onClose={onClose} maxWidth="max-w-2xl">
        {isFallback && (
          <div className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-3">
            <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-700 dark:text-amber-300">
              AI was unavailable, so a basic schedule was generated. You can edit any task below before saving.
            </p>
          </div>
        )}

        <div className="mb-4">
          <label className="label">Plan Title</label>
          <input
            className="input"
            value={planTitle}
            onChange={(e) => setPlanTitle(e.target.value)}
          />
        </div>

        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {draftTasks.length} tasks generated
          </p>
          <button
            onClick={handleRegenerate}
           className="inline-flex items-center gap-1 text-sm text-[var(--accent)] hover:underline"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Regenerate
          </button>
        </div>

        {genError && (
          <div className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 p-3">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-700 dark:text-rose-300">{genError}</p>
          </div>
        )}

        <div className="max-h-[400px] overflow-y-auto space-y-2 pr-1">
          {draftTasks.map((task, idx) => {
            const subj = subjects.find((s) => s.id === task.subject_id);
            const color = subj?.color || 'violet';
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-navy-800 p-3 space-y-2"
              >
                <div className="flex items-start gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full mt-2 ${colorClasses[color] || colorClasses.violet}`} />
                  <input
                    className="input flex-1 !py-1.5 !px-2.5 text-sm font-medium"
                    value={task.title || ''}
                    onChange={(e) => updateDraftTask(idx, { title: e.target.value })}
                  />
                  <button
                    onClick={() => removeDraftTask(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20 shrink-0"
                    aria-label="Remove task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pl-4">
                  <input
                    type="date"
                    className="input !py-1.5 !px-2.5 text-sm"
                    value={task.scheduled_date || ''}
                    onChange={(e) => updateDraftTask(idx, { scheduled_date: e.target.value })}
                  />
                  <select
                    className="input !py-1.5 !px-2.5 text-sm"
                    value={task.duration_minutes || 60}
                    onChange={(e) => updateDraftTask(idx, { duration_minutes: parseInt(e.target.value) || 60 })}
                  >
                    {[15, 30, 45, 60, 90, 120, 180, 240].map((m) => (
                      <option key={m} value={m}>{formatDuration(m)}</option>
                    ))}
                  </select>
                </div>
                {task.description && (
                  <input
                    className="input !py-1.5 !px-2.5 text-xs ml-4"
                    value={task.description}
                    onChange={(e) => updateDraftTask(idx, { description: e.target.value })}
                  />
                )}
              </div>
            );
          })}
          {draftTasks.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">
              No tasks left. Regenerate or cancel.
            </p>
          )}
        </div>

        <div className="flex gap-3 pt-4">
          <Button
            size="md"
            className="flex-1"
            onClick={handleConfirmSave}
            disabled={saving || draftTasks.length === 0}
          >
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><CheckCircle2 className="h-4 w-4" /> Save Schedule</>}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </ModalShell>
    );
  }

  // ── Input Phase ───────────────────────────────────────
  return (
    <ModalShell title="AI Study Schedule" onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Select Subjects</label>
          {subjects.length === 0 ? (
            <p className="text-sm text-amber-500">Add subjects first to generate a schedule.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSubject(s.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                    selectedSubjectIds.includes(s.id)
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'bg-white text-slate-600 border border-slate-200 dark:bg-navy-800 dark:text-slate-300 dark:border-navy-700'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${colorClasses[s.color] || colorClasses.violet}`} />
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Hours / Day</label>
            <input type="number" min="1" max="16" className="input" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} />
          </div>
          <div>
            <label className="label">Exam Date</label>
            <input type="date" className="input" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Difficulty</label>
          <div className="flex gap-2">
            {difficultyLevels.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium capitalize transition-all ${
                  difficulty === d
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'bg-white text-slate-600 border border-slate-200 dark:bg-navy-800 dark:text-slate-300 dark:border-navy-700'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Topics to Cover (optional)</label>
          <textarea className="input min-h-[80px] resize-y" value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="e.g. Integration techniques, cell biology, World War II causes..." />
        </div>

        {genError && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 p-3">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
            <p className="text-sm text-rose-700 dark:text-rose-300">{genError}</p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button type="submit" size="md" className="flex-1" disabled={!canGenerate}>
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="h-4 w-4" /> Generate Schedule</>}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </ModalShell>
  );
}

// ── Modal: Task ───────────────────────────────────────────

function TaskModal({ task, onClose, onSave, subjects }) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [scheduledDate, setScheduledDate] = useState(task?.scheduled_date || todayStr());
  const [durationMinutes, setDurationMinutes] = useState(task?.duration_minutes || 60);
  const [subjectId, setSubjectId] = useState(task?.subject_id || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim() || null,
      scheduled_date: scheduledDate || null,
      duration_minutes: parseInt(durationMinutes) || 60,
      subject_id: subjectId || null,
    });
  };

  return (
    <ModalShell title={task ? 'Edit Task' : 'Add Task'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Task Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Review Chapter 5" autoFocus required />
        </div>
        <div>
          <label className="label">Description (optional)</label>
          <textarea className="input min-h-[60px] resize-y" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What to study..." />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Duration (min)</label>
            <input type="number" min="15" max="240" step="15" className="input" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Subject (optional)</label>
          <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">No subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="submit" size="md" className="flex-1">{task ? 'Save Changes' : 'Add Task'}</Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </ModalShell>
  );
}

