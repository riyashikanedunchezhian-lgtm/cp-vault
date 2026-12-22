import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { DailyNote, Problem, StudyPlan, StudyTask } from '@/types';
import { db } from '@/database/db';
import { logActivity } from '@/services/problems';
import { addDaysToDateKey, formatShortDate, toLocalDateKey } from '@/utils/date';
import { createUid } from '@/utils/id';

interface StudyPlannerPageProps {
  problems: Problem[];
  studyPlans: StudyPlan[];
  studyTasks: StudyTask[];
  dailyNotes: DailyNote[];
  dailyGoalProblems: number;
  weeklyGoalProblems: number;
  monthlyGoalProblems: number;
}

export const StudyPlannerPage: React.FC<StudyPlannerPageProps> = ({
  problems,
  studyPlans,
  studyTasks,
  dailyNotes,
  dailyGoalProblems,
  weeklyGoalProblems,
  monthlyGoalProblems,
}) => {
  const todayKey = toLocalDateKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskProblemId, setTaskProblemId] = useState('');
  const [taskTopic, setTaskTopic] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Study plan creation
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planTopics, setPlanTopics] = useState('');

  const weekKeys = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < 7; i++) arr.push(addDaysToDateKey(todayKey, i));
    return arr;
  }, [todayKey]);

  const activeNote = dailyNotes.find((d) => d.date === selectedDate)?.content || '';
  const [noteDraft, setNoteDraft] = useState<string>(activeNote);

  const selectDate = (dk: string) => {
    setSelectedDate(dk);
    setNoteDraft(dailyNotes.find((d) => d.date === dk)?.content || '');
  };

  const missedTasks = useMemo(
    () => studyTasks.filter((t) => !t.completed && t.scheduledDate < todayKey),
    [studyTasks, todayKey]
  );

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title =
      taskTitle.trim() || problems.find((p) => p.id === taskProblemId)?.title || '';
    if (!title) return;
    await db.studyTasks.add({
      id: createUid('task'),
      title,
      problemId: taskProblemId || undefined,
      topic: taskTopic.trim() || undefined,
      scheduledDate: selectedDate,
      completed: false,
      order: studyTasks.length,
      createdAt: new Date().toISOString(),
    });
    setTaskTitle('');
    setTaskProblemId('');
    setTaskTopic('');
  };

  const handleToggleTask = async (t: StudyTask) => {
    const nextCompleted = !t.completed;
    await db.studyTasks.update(t.id, {
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : undefined,
    });
    if (nextCompleted) {
      await logActivity({ type: 'task_completed', problemId: t.problemId, topic: t.topic });
    }
  };

  const handleRescheduleMissed = async () => {
    for (const t of missedTasks) {
      await db.studyTasks.update(t.id, { scheduledDate: todayKey });
    }
  };

  const handleSaveDailyNote = async (val: string) => {
    setNoteDraft(val);
    await db.dailyNotes.put({ date: selectedDate, content: val, updatedAt: new Date().toISOString() });
  };

  const handleDropOnDate = async (targetDate: string) => {
    if (!draggingId) return;
    await db.studyTasks.update(draggingId, { scheduledDate: targetDate });
    setDraggingId(null);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim()) return;
    const now = new Date().toISOString();
    await db.studyPlans.add({
      id: createUid('plan'),
      name: planName.trim(),
      description: planDesc.trim(),
      topicFocus: planTopics.split(',').map((s) => s.trim()).filter(Boolean),
      dailyGoalProblems,
      weeklyGoalProblems,
      monthlyGoalProblems,
      dailyFocusMinutesGoal: 90,
      startDate: todayKey,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    setPlanName('');
    setPlanDesc('');
    setPlanTopics('');
    setShowPlanForm(false);
  };

  const tasksForSelected = studyTasks.filter((t) => t.scheduledDate === selectedDate);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-vault-text">Study Planner</h1>
          <p className="text-xs text-vault-textMuted">Drag tasks across days, track goals, and manage custom plans.</p>
        </div>
        <div className="flex items-center gap-2">
          {missedTasks.length > 0 && (
            <button type="button" onClick={handleRescheduleMissed} className="vault-btn-secondary text-xs">
              <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
              Reschedule {missedTasks.length} missed to today
            </button>
          )}
          <button type="button" onClick={() => setShowPlanForm((v) => !v)} className="vault-btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" /> New Study Plan
          </button>
        </div>
      </div>

      {/* Goal Banner */}
      <div className="grid grid-cols-3 gap-3">
        <div className="vault-card p-3.5">
          <div className="text-[11px] text-vault-textDim">Daily Goal</div>
          <div className="mt-0.5 text-lg font-bold text-vault-text">{dailyGoalProblems} problems</div>
        </div>
        <div className="vault-card p-3.5">
          <div className="text-[11px] text-vault-textDim">Weekly Goal</div>
          <div className="mt-0.5 text-lg font-bold text-vault-text">{weeklyGoalProblems} problems</div>
        </div>
        <div className="vault-card p-3.5">
          <div className="text-[11px] text-vault-textDim">Monthly Goal</div>
          <div className="mt-0.5 text-lg font-bold text-vault-text">{monthlyGoalProblems} problems</div>
        </div>
      </div>

      {showPlanForm && (
        <form onSubmit={handleCreatePlan} className="vault-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
          <input type="text" value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="Plan name (e.g., DP Sprint)" className="vault-input text-xs" required />
          <input type="text" value={planDesc} onChange={(e) => setPlanDesc(e.target.value)} placeholder="Goal description" className="vault-input text-xs" />
          <input type="text" value={planTopics} onChange={(e) => setPlanTopics(e.target.value)} placeholder="Topics (comma-separated)" className="vault-input text-xs" />
          <button type="submit" className="vault-btn-primary text-xs">Create Plan</button>
        </form>
      )}

      {/* 7-Day Drag-and-Drop Board */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
        {weekKeys.map((dk) => {
          const dayTasks = studyTasks.filter((t) => t.scheduledDate === dk);
          const isSelected = dk === selectedDate;
          return (
            <div
              key={dk}
              onClick={() => selectDate(dk)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOnDate(dk)}
              className={`min-h-[130px] cursor-pointer rounded-xl border p-2.5 transition-colors ${
                isSelected ? 'border-vault-accent bg-vault-accentSoft' : 'border-vault-border bg-vault-card hover:border-vault-borderSubtle'
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-mono font-semibold text-vault-text">
                  {dk === todayKey ? 'Today' : dk.slice(5)}
                </span>
                <span className="text-vault-textDim">{dayTasks.length}</span>
              </div>
              <div className="space-y-1.5">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDraggingId(t.id)}
                    className="rounded-md border border-vault-border bg-vault-bg px-2 py-1 text-[11px] text-vault-text cursor-grab"
                  >
                    <span className={t.completed ? 'line-through text-vault-textDim' : ''}>{t.title}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Day Checklist & Notes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="vault-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-vault-text">
              <Calendar className="h-4 w-4 text-vault-accent" />
              Tasks for {formatShortDate(selectedDate)}
            </h2>
          </div>

          <form onSubmit={handleAddTask} className="space-y-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add study task (or pick a saved problem below)..."
              className="vault-input py-1.5 text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={taskProblemId}
                onChange={(e) => setTaskProblemId(e.target.value)}
                className="vault-input flex-1 py-1.5 text-xs"
              >
                <option value="">Optional linked problem</option>
                {problems.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <input
                type="text"
                value={taskTopic}
                onChange={(e) => setTaskTopic(e.target.value)}
                placeholder="Topic"
                className="vault-input w-32 py-1.5 text-xs"
              />
              <button type="submit" className="vault-btn-primary py-1.5 text-xs">Add</button>
            </div>
          </form>

          <div className="divide-y divide-vault-borderSubtle">
            {tasksForSelected.length === 0 ? (
              <p className="py-6 text-center text-xs text-vault-textDim">No tasks planned for this day.</p>
            ) : (
              tasksForSelected.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 py-2">
                  <button
                    type="button"
                    onClick={() => handleToggleTask(t)}
                    className="flex items-center gap-2.5 text-left text-xs"
                  >
                    <CheckCircle2 className={`h-4 w-4 ${t.completed ? 'text-emerald-400' : 'text-vault-textDim'}`} />
                    <span className={t.completed ? 'line-through text-vault-textDim' : 'text-vault-text'}>
                      {t.title}
                    </span>
                    {t.topic && <span className="rounded bg-vault-bg px-1.5 py-0.5 text-[10px] text-vault-textDim">{t.topic}</span>}
                  </button>
                  <button type="button" onClick={() => db.studyTasks.delete(t.id)} className="text-vault-textDim hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="vault-card p-4 space-y-3">
          <h2 className="text-sm font-semibold text-vault-text">Daily Notes ({formatShortDate(selectedDate)})</h2>
          <textarea
            rows={7}
            value={noteDraft}
            onChange={(e) => handleSaveDailyNote(e.target.value)}
            placeholder="Reflect on today's session, key takeaways, or what to review tomorrow..."
            className="vault-input text-xs leading-relaxed"
          />
          {studyPlans.length > 0 && (
            <div className="border-t border-vault-borderSubtle pt-3">
              <div className="mb-2 text-xs font-semibold text-vault-textMuted">Active Study Plans</div>
              <div className="space-y-2">
                {studyPlans.map((pl) => (
                  <div key={pl.id} className="flex items-center justify-between rounded-lg border border-vault-border bg-vault-bg/60 px-3 py-2 text-xs">
                    <div>
                      <div className="font-medium text-vault-text">{pl.name}</div>
                      <div className="text-[11px] text-vault-textDim">{pl.topicFocus.join(', ') || pl.description || 'Custom plan'}</div>
                    </div>
                    <button type="button" onClick={() => db.studyPlans.delete(pl.id)} className="text-vault-textDim hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
