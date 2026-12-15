import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock,
  Edit2,
  Gift,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { DaySelector } from '../components/DaySelector';
import { useSecretSanta } from '../hooks/useSecretSanta';
import {
  formatDayKey,
  formatDayLabel,
  getTodayDecDay,
  parseDayNumber,
} from '../lib/dates';
import type { DecryptedTask } from '../types';

interface ChildsWishesPageProps {
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function ChildsWishesPage({ onToast }: ChildsWishesPageProps) {
  const { myPick, fetchChildTasks, addTaskForChild, updateTaskForChild } =
    useSecretSanta();
  const [tasks, setTasks] = useState<DecryptedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [assignDay, setAssignDay] = useState<number>(
    () => getTodayDecDay() ?? 1
  );
  const [taskText, setTaskText] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draftEditText, setDraftEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadChildTasks = useCallback(async () => {
    if (!myPick) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchChildTasks();
      setTasks(res?.tasks ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your child's tasks."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchChildTasks, myPick]);

  useEffect(() => {
    void loadChildTasks();
  }, [loadChildTasks]);

  const tasksByDayMap = useMemo(() => {
    const map = new Map<number, DecryptedTask[]>();
    for (const task of tasks) {
      const day = parseDayNumber(task.date) ?? 1;
      const existing = map.get(day) ?? [];
      existing.push(task);
      map.set(day, existing);
    }
    return map;
  }, [tasks]);

  const daysWithTasks = useMemo(
    () => new Set(tasksByDayMap.keys()),
    [tasksByDayMap]
  );

  const selectedDayTasks = useMemo(
    () => tasksByDayMap.get(assignDay) ?? [],
    [tasksByDayMap, assignDay]
  );

  const dayHasTask = selectedDayTasks.length >= 1;

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dayHasTask) {
      onToast(`Only 1 task allowed for ${formatDayLabel(assignDay)}.`, 'error');
      return;
    }
    const trimmed = taskText.trim();
    if (!trimmed) return;

    setAssigning(true);
    try {
      await addTaskForChild({
        text: trimmed,
        date: formatDayKey(assignDay),
        completed: false,
      });
      setTaskText('');
      await loadChildTasks();
      onToast(
        `Task added for ${myPick?.child_nickname} on ${formatDayLabel(assignDay)}!`,
        'success'
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to add task.',
        'error'
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent, task: DecryptedTask) => {
    e.preventDefault();
    const trimmed = draftEditText.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    try {
      await updateTaskForChild(task.id, {
        text: trimmed,
        date: task.date,
        completed: task.completed,
      });
      setEditingTaskId(null);
      await loadChildTasks();
      onToast('Task updated.', 'success');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to update task.',
        'error'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  if (!myPick) return null;

  return (
    <section aria-labelledby="child-wishes-heading" className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#166534] dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold mb-2">
            Step 2 of 2
          </span>
          <h2
            id="child-wishes-heading"
            className="text-2xl font-bold text-stone-900 dark:text-stone-100"
          >
            Daily tasks for {myPick.child_nickname}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Pick a day (1 task per day), add a task for {myPick.child_nickname},
            and see when they mark it completed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadChildTasks()}
          disabled={loading}
          aria-label="Refresh child's tasks"
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center justify-center shrink-0 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-4 text-sm text-[#B91C1C] dark:text-red-300"
        >
          {error}
        </div>
      )}

      <DaySelector
        selectedDay={assignDay}
        onSelectDay={setAssignDay}
        daysWithTasks={daysWithTasks}
      />

      {!dayHasTask ? (
        <form
          onSubmit={handleAssignTask}
          className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 p-4 shadow-sm space-y-3"
        >
          <label
            htmlFor="assign-child-task"
            className="block text-sm font-semibold text-stone-800 dark:text-stone-200"
          >
            Add 1 task for {myPick.child_nickname} on {formatDayLabel(assignDay)}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="assign-child-task"
              type="text"
              required
              value={taskText}
              onChange={(e) => setTaskText(e.target.value)}
              placeholder={`Write a daily task for ${formatDayLabel(assignDay)}...`}
              className="flex-1 min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3.5 py-2 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#166534]"
            />
            <button
              type="submit"
              disabled={assigning || !taskText.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#166534]"
            >
              <Plus className="w-4 h-4" />
              {assigning ? 'Adding...' : 'Add task'}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-900 dark:text-amber-100 font-medium">
          1 task per day — {formatDayLabel(assignDay)} already has a task.
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <h3 className="text-lg font-bold text-stone-800 dark:text-stone-200">
          {formatDayLabel(assignDay)}
        </h3>
        <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
          {selectedDayTasks.length} / 1 task
        </span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-white/70 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 animate-pulse"
            />
          ))}
        </div>
      ) : selectedDayTasks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-8 text-center space-y-2 shadow-sm">
          <CalendarHeart className="w-10 h-10 mx-auto text-[#B91C1C] dark:text-red-400" />
          <p className="text-base font-semibold text-stone-800 dark:text-stone-200">
            No task for {formatDayLabel(assignDay)} yet
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Add 1 daily task above for {myPick.child_nickname}.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {selectedDayTasks.map((task) => {
            const isEditing = editingTaskId === task.id;
            return (
              <div
                key={task.id}
                className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 p-4 shadow-sm"
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => void handleSaveEdit(e, task)}
                    className="space-y-3"
                  >
                    <label htmlFor={`edit-child-task-${task.id}`} className="sr-only">
                      Edit task
                    </label>
                    <textarea
                      id={`edit-child-task-${task.id}`}
                      rows={2}
                      required
                      value={draftEditText}
                      onChange={(e) => setDraftEditText(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#166534]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTaskId(null)}
                        disabled={savingEdit}
                        className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-sm font-medium inline-flex items-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800"
                      >
                        <X className="w-4 h-4" />
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit || !draftEditText.trim()}
                        className="min-h-[44px] px-4 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <Check className="w-4 h-4" />
                        {savingEdit ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Gift className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              task.completed
                                ? 'bg-emerald-100 text-[#166534] dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                            }`}
                          >
                            {task.completed ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                Completed
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                Pending
                              </>
                            )}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                            {task.createdByRole === 'santa'
                              ? 'Sent by you'
                              : `From ${myPick.child_nickname}`}
                          </span>
                        </div>
                        <p
                          className={`text-base whitespace-pre-wrap break-words leading-relaxed ${
                            task.completed
                              ? 'line-through text-stone-400 dark:text-stone-500'
                              : 'text-stone-800 dark:text-stone-100'
                          }`}
                        >
                          {task.text}
                        </p>
                      </div>
                    </div>

                    {task.createdByRole === 'santa' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setDraftEditText(task.text);
                        }}
                        aria-label="Edit task"
                        className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:hover:text-stone-200 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-[#166534] shrink-0"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
