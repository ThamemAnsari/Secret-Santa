import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  Check,
  CheckCheck,
  Clock,
  Edit2,
  Flame,
  Plus,
  RefreshCw,
  Shuffle,
  X,
} from 'lucide-react';
import { DaySelector } from '../components/DaySelector';
import { ProgressSummary } from '../components/ProgressSummary';
import { TicketShell } from '../components/TicketShell';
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

const MAX_LENGTH = 200;

const IDEAS = [
  'Tell someone in your family one thing you like about them.',
  'Draw a picture and show it to someone.',
  'Do one kind thing without being asked.',
  'Read a few pages of your favorite book.',
];

const inputClasses =
  'w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/30';

export function ChildsWishesPage({ onToast }: ChildsWishesPageProps) {
  const { myPick, fetchChildTasks, addTaskForChild, updateTaskForChild } =
    useSecretSanta();
  const [tasks, setTasks] = useState<DecryptedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [assignDay, setAssignDay] = useState<number>(() => getTodayDecDay() ?? 1);
  const [taskText, setTaskText] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draftEditText, setDraftEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [roastingTaskId, setRoastingTaskId] = useState<string | null>(null);
  const [draftRoast, setDraftRoast] = useState('');
  const [savingRoast, setSavingRoast] = useState(false);

  const childDisplay = 'your child';

  const loadChildTasks = useCallback(
    async (silent = false) => {
      if (!myPick) {
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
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
    },
    [fetchChildTasks, myPick]
  );

  useEffect(() => {
    void loadChildTasks();
  }, [loadChildTasks]);

  const tasksByDayMap = useMemo(() => {
    const map = new Map<number, DecryptedTask[]>();
    for (const task of tasks) {
      const day = parseDayNumber(task.date) ?? 1;
      map.set(day, [...(map.get(day) ?? []), task]);
    }
    return map;
  }, [tasks]);

  const daysWithTasks = useMemo(() => new Set(tasksByDayMap.keys()), [tasksByDayMap]);
  const selectedDayTasks = useMemo(
    () => tasksByDayMap.get(assignDay) ?? [],
    [tasksByDayMap, assignDay]
  );
  const doneCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const dayHasTask = selectedDayTasks.length >= 1;

  const handleSelectDay = (day: number) => {
    setAssignDay(day);
    setEditingTaskId(null);
    setRoastingTaskId(null);
  };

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
      await loadChildTasks(true);
      onToast(`Task sent for ${formatDayLabel(assignDay)}!`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to add task.', 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent, task: DecryptedTask) => {
    e.preventDefault();
    const trimmed = draftEditText.trim();
    if (!trimmed || trimmed === task.text) return;
    setSavingEdit(true);
    try {
      await updateTaskForChild(task.id, {
        text: trimmed,
        date: task.date,
        completed: task.completed,
        swapCount: task.swapCount,
        swapRequested: false,
        swapReason: undefined,
        roast: task.roast,
      });
      setEditingTaskId(null);
      await loadChildTasks(true);
      onToast('Task updated.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update task.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveRoast = async (e: React.FormEvent, task: DecryptedTask) => {
    e.preventDefault();
    const trimmed = draftRoast.trim();
    setSavingRoast(true);
    try {
      await updateTaskForChild(task.id, {
        text: task.text,
        date: task.date,
        completed: task.completed,
        swapCount: task.swapCount,
        swapRequested: task.swapRequested,
        swapReason: task.swapReason,
        roast: trimmed || undefined,
      });
      setRoastingTaskId(null);
      await loadChildTasks(true);
      onToast(trimmed ? 'Roast sent to your child!' : 'Roast cleared.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save roast.', 'error');
    } finally {
      setSavingRoast(false);
    }
  };

  if (!myPick) return null;

  return (
    <section aria-labelledby="child-wishes-heading" className="space-y-5 sm:space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#166534] dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold mb-2">
            Step 2 of 2
          </span>
          <h2
            id="child-wishes-heading"
            className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100"
          >
            Daily tasks for {childDisplay}
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400 max-w-prose">
            Choose a day and send one task. You will see when it is opened and
            when it is completed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadChildTasks()}
          disabled={loading}
          aria-label="Refresh tasks"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-4 text-sm text-[#B91C1C] dark:text-red-300"
        >
          <span>{error} Check your connection and try again.</span>
          <button
            type="button"
            onClick={() => void loadChildTasks()}
            className="min-h-[44px] px-4 rounded-xl bg-[#B91C1C] text-white font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#B91C1C]"
          >
            Try again
          </button>
        </div>
      )}

      <ProgressSummary
        done={doneCount}
        total={tasks.length}
        title="Your child's progress"
        emptyText="Send the first task to get started."
      />

      <DaySelector
        selectedDay={assignDay}
        onSelectDay={handleSelectDay}
        daysWithTasks={daysWithTasks}
      />

      <h3 className="text-lg font-bold text-stone-800 dark:text-stone-200">
        {formatDayLabel(assignDay)}
      </h3>

      {loading ? (
        <div className="h-40 sm:h-28 rounded-2xl bg-white/70 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 animate-pulse" />
      ) : !dayHasTask ? (
        <form
          onSubmit={handleAssignTask}
          className="rounded-2xl border-2 border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <CalendarHeart className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[#B91C1C] dark:text-red-400" />
            <div className="min-w-0">
              <label
                htmlFor="assign-child-task"
                className="block text-base font-semibold text-stone-900 dark:text-stone-100"
              >
                What should {childDisplay} do on {formatDayLabel(assignDay)}?
              </label>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Keep it short and doable in a day.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <input
              id="assign-child-task"
              type="text"
              required
              maxLength={MAX_LENGTH}
              autoComplete="off"
              enterKeyHint="send"
              value={taskText}
              onChange={(e) => setTaskText(e.target.value)}
              placeholder="Write a task..."
              className={`${inputClasses} min-h-[48px]`}
            />
            <p
              className={`text-right text-xs ${
                taskText.length > MAX_LENGTH * 0.9
                  ? 'text-[#B91C1C] dark:text-red-300'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              {taskText.length} / {MAX_LENGTH}
            </p>
          </div>

          {taskText.length === 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Need an idea? Tap one to start.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                {IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setTaskText(idea)}
                    className="w-full sm:w-auto min-h-[44px] px-3.5 py-2 rounded-xl sm:rounded-full border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 text-sm text-stone-800 dark:text-stone-200 text-left hover:border-[#166534] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534]"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={assigning || !taskText.trim()}
            className="w-full sm:w-auto min-h-[52px] sm:min-h-[48px] px-6 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-base sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#166534]"
          >
            <Plus className="w-4 h-4" />
            {assigning ? 'Sending...' : `Send task for ${formatDayLabel(assignDay)}`}
          </button>
        </form>
      ) : (
        <div aria-live="polite" className="space-y-3">
          {selectedDayTasks.map((task) => {
            const isEditing = editingTaskId === task.id;
            const fromSanta = task.createdByRole === 'santa';
            const unchanged = draftEditText.trim() === task.text;

            if (isEditing) {
              return (
                <TicketShell
                  key={task.id}
                  done={task.completed}
                  editing
                  body={
                    <form
                      onSubmit={(e) => void handleSaveEdit(e, task)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape' && !savingEdit) setEditingTaskId(null);
                      }}
                      className="space-y-3"
                    >
                      <label
                        htmlFor={`edit-child-task-${task.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] dark:text-emerald-400"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit task for {formatDayLabel(assignDay)}
                      </label>
                      <textarea
                        id={`edit-child-task-${task.id}`}
                        rows={4}
                        required
                        autoFocus
                        maxLength={MAX_LENGTH}
                        value={draftEditText}
                        onChange={(e) => setDraftEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                            e.currentTarget.form?.requestSubmit();
                          }
                        }}
                        className={inputClasses}
                      />
                      <p className="text-xs text-stone-500 dark:text-stone-400 flex justify-between">
                        <span className="hidden sm:inline">
                          Ctrl or Cmd+Enter to save, Esc to cancel
                        </span>
                        <span className="ml-auto">
                          {draftEditText.length} / {MAX_LENGTH}
                        </span>
                      </p>
                      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          disabled={savingEdit}
                          className="min-h-[48px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
                        >
                          <X className="w-4 h-4" />
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit || !draftEditText.trim() || unchanged}
                          className="min-h-[48px] px-5 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#166534]"
                        >
                          <Check className="w-4 h-4" />
                          {savingEdit ? 'Saving...' : 'Save changes'}
                        </button>
                      </div>
                    </form>
                  }
                />
              );
            }

            return (
              <TicketShell
                key={task.id}
                done={task.completed}
                body={
                  <>
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                        {fromSanta ? 'Sent by you' : `From ${childDisplay}`}
                      </span>
                      {fromSanta && (
                        <span
                          title={
                            task.readAt
                              ? `Seen ${new Date(task.readAt).toLocaleString()}`
                              : 'Not seen yet'
                          }
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                            task.readAt
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                              : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                          }`}
                        >
                          {task.readAt ? (
                            <CheckCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          {task.readAt ? 'Seen' : 'Sent'}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-base sm:text-lg leading-normal sm:leading-relaxed whitespace-pre-wrap break-words ${
                        task.completed
                          ? 'line-through text-stone-500 dark:text-stone-400'
                          : 'text-stone-900 dark:text-stone-100'
                      }`}
                    >
                      {task.text}
                    </p>

                    {task.swapRequested && (
                      <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 px-3 py-2 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-0.5">
                        <p className="font-bold flex items-center gap-1.5">
                          <Shuffle className="w-3.5 h-3.5" />
                          Your child asked for another task ({task.swapCount}/2 swaps used)
                        </p>
                        {task.swapReason && (
                          <p className="text-amber-800 dark:text-amber-300">
                            Reason: &ldquo;{task.swapReason}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    {task.roast?.trim() && roastingTaskId !== task.id && (
                      <div className="mt-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs sm:text-sm text-stone-800 dark:text-stone-100 flex items-start gap-2">
                        <Flame className="w-4 h-4 text-[#B91C1C] dark:text-red-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="font-bold text-[#B91C1C] dark:text-red-300">
                            Your Roast:{' '}
                          </span>
                          <span className="break-words">{task.roast}</span>
                        </div>
                      </div>
                    )}

                    {roastingTaskId === task.id ? (
                      <form
                        onSubmit={(e) => void handleSaveRoast(e, task)}
                        className="mt-3 space-y-2.5 pt-2 border-t border-stone-200/70 dark:border-stone-800"
                      >
                        <label
                          htmlFor={`roast-${task.id}`}
                          className="block text-xs font-bold text-[#B91C1C] dark:text-red-300"
                        >
                          Roast your child for not finishing this task
                        </label>
                        <input
                          id={`roast-${task.id}`}
                          type="text"
                          maxLength={160}
                          autoFocus
                          value={draftRoast}
                          onChange={(e) => setDraftRoast(e.target.value)}
                          placeholder="e.g. Even the reindeer finished faster than you!"
                          className={inputClasses}
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={savingRoast}
                            className="min-h-[44px] px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <Flame className="w-3.5 h-3.5" />
                            {savingRoast ? 'Sending...' : 'Save roast'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRoastingTaskId(null)}
                            disabled={savingRoast}
                            className="min-h-[44px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold inline-flex items-center gap-1 hover:bg-stone-50 dark:hover:bg-stone-800"
                          >
                            <X className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      fromSanta && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setDraftEditText(task.text);
                              setRoastingTaskId(null);
                            }}
                            className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 text-stone-700 dark:text-stone-200 text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            {task.swapRequested ? 'Send replacement task' : 'Edit task'}
                          </button>
                          {!task.completed && (
                            <button
                              type="button"
                              onClick={() => {
                                setRoastingTaskId(task.id);
                                setDraftRoast(task.roast ?? '');
                                setEditingTaskId(null);
                              }}
                              className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-[#B91C1C] dark:text-red-300 text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-red-100 dark:hover:bg-red-950/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                            >
                              <Flame className="w-3.5 h-3.5" />
                              {task.roast?.trim() ? 'Edit roast' : 'Roast child'}
                            </button>
                          )}
                        </div>
                      )
                    )}
                  </>
                }
                aside={
                  <div role="status" className="flex sm:flex-col items-center gap-2.5 sm:gap-1.5">
                    <span
                      className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full flex items-center justify-center ${
                        task.completed
                          ? 'bg-[#166534] text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {task.completed ? (
                        <Check className="w-4 h-4 sm:w-6 sm:h-6" strokeWidth={3} />
                      ) : (
                        <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </span>
                    <span className="text-sm sm:text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {task.completed ? 'Completed' : 'Not done yet'}
                    </span>
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </section>
  );
}