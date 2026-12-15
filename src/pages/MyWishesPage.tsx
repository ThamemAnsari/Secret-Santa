import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DaySelector } from '../components/DaySelector';
import { TaskCard } from '../components/TaskCard';
import { useSecretSanta } from '../hooks/useSecretSanta';
import {
  formatDayKey,
  formatDayLabel,
  getTodayDecDay,
  parseDayNumber,
} from '../lib/dates';
import type { DecryptedTask } from '../types';

interface MyWishesPageProps {
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function MyWishesPage({ onToast }: MyWishesPageProps) {
  const { fetchMyTasks, addTask, updateTask, deleteTask, hasSanta } =
    useSecretSanta();

  const [selectedDay, setSelectedDay] = useState<number>(
    () => getTodayDecDay() ?? 1
  );
  const [tasks, setTasks] = useState<DecryptedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newText, setNewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState<DecryptedTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMyTasks();
      setTasks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [fetchMyTasks]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const selectedDayKey = formatDayKey(selectedDay);

  const daysWithTasks = useMemo(() => {
    const set = new Set<number>();
    for (const t of tasks) {
      const d = parseDayNumber(t.date);
      if (d !== null) set.add(d);
    }
    return set;
  }, [tasks]);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.date === selectedDayKey),
    [tasks, selectedDayKey]
  );

  const dayHasTask = dayTasks.length >= 1;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dayHasTask) {
      onToast(`Only 1 task allowed for ${formatDayLabel(selectedDay)}.`, 'error');
      return;
    }
    const trimmed = newText.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      await addTask({ text: trimmed, date: selectedDayKey, completed: false });
      setNewText('');
      setMobileSheetOpen(false);
      await loadTasks();
      onToast('Task added!', 'success');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to add task.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (task: DecryptedTask, updatedText: string) => {
    try {
      await updateTask(task.id, {
        text: updatedText,
        date: task.date,
        completed: task.completed,
      });
      await loadTasks();
      onToast('Task updated.', 'success');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to update task.',
        'error'
      );
    }
  };

  const handleToggleComplete = async (task: DecryptedTask) => {
    try {
      await updateTask(task.id, {
        text: task.text,
        date: task.date,
        completed: !task.completed,
      });
      await loadTasks();
      onToast(
        !task.completed ? 'Marked as completed!' : 'Marked as pending.',
        'success'
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to update status.',
        'error'
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await deleteTask(taskToDelete.id);
      setTaskToDelete(null);
      await loadTasks();
      onToast('Task deleted.', 'info');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to delete task.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="wishes-heading" className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="wishes-heading"
            className="text-2xl font-bold text-stone-900 dark:text-stone-100"
          >
            My Tasks
          </h2>
          <div className="flex items-center gap-2">
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${
                hasSanta
                  ? 'bg-emerald-100 text-[#166534] dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
              }`}
            >
              {hasSanta ? 'Santa linked' : 'Awaiting Santa'}
            </span>
            <button
              type="button"
              onClick={() => void loadTasks()}
              disabled={loading}
              aria-label="Refresh my tasks"
              className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          View tasks from your Secret Santa or add 1 task per day (Dec 1–25), and
          mark each one completed or pending.
        </p>
      </header>

      <DaySelector
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        daysWithTasks={daysWithTasks}
      />

      <div className="flex items-center justify-between pt-1">
        <h3 className="text-lg font-bold text-stone-800 dark:text-stone-200">
          {formatDayLabel(selectedDay)}
        </h3>
        <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
          {dayTasks.length} / 1 task
        </span>
      </div>

      {/* Desktop inline add form (hidden once the day already has 1 task) */}
      {!dayHasTask && (
        <form
          onSubmit={handleAdd}
          className="hidden md:block rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 p-4 shadow-sm space-y-3"
        >
          <label
            htmlFor="desktop-wish-input"
            className="block text-sm font-semibold text-stone-700 dark:text-stone-200"
          >
            Add a task for {formatDayLabel(selectedDay)} (1 per day)
          </label>
          <div className="flex gap-3">
            <input
              id="desktop-wish-input"
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Write a wish, clue, or gift idea..."
              className="flex-1 min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3.5 py-2 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            />
            <button
              type="submit"
              disabled={submitting || !newText.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#B91C1C]"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-4 text-sm text-[#B91C1C] dark:text-red-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-white/70 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 animate-pulse"
            />
          ))}
        </div>
      ) : dayTasks.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 p-8 text-center space-y-2 shadow-sm">
          <Sparkles className="w-9 h-9 mx-auto text-amber-500" />
          <p className="text-base font-semibold text-stone-800 dark:text-stone-200">
            No task yet for this day
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Tasks from your Secret Santa or your own task for{' '}
            {formatDayLabel(selectedDay)} will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {dayTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={handleEdit}
              onToggleComplete={handleToggleComplete}
              onRequestDelete={setTaskToDelete}
            />
          ))}
        </div>
      )}

      {/* Mobile Floating Action Button (only when day has no task yet) */}
      {!dayHasTask && (
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          aria-label={`Add task for ${formatDayLabel(selectedDay)}`}
          className="md:hidden fixed right-4 bottom-24 z-20 min-h-[52px] px-5 rounded-full bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold shadow-lg flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#B91C1C]"
        >
          <Plus className="w-5 h-5" />
          <span>Add task</span>
        </button>
      )}

      {/* Mobile Bottom Sheet Modal */}
      {mobileSheetOpen && !dayHasTask && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-sheet-title"
        >
          <div className="w-full rounded-t-3xl bg-white dark:bg-stone-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl border-t border-stone-200 dark:border-stone-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3
                id="mobile-sheet-title"
                className="text-lg font-bold text-stone-900 dark:text-stone-100"
              >
                New task for {formatDayLabel(selectedDay)}
              </h3>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label
                  htmlFor="mobile-wish-input"
                  className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  Task (1 per day)
                </label>
                <textarea
                  id="mobile-wish-input"
                  rows={3}
                  required
                  autoFocus
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Write a wish, clue, or gift idea..."
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !newText.trim()}
                className="w-full min-h-[48px] rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold shadow-sm disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
              >
                {submitting ? 'Encrypting & Saving...' : 'Save'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete this task?"
        description="This will permanently remove this encrypted item."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setTaskToDelete(null)}
      />
    </section>
  );
}
