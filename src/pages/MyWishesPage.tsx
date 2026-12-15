import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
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
  onUnreadChange?: (count: number) => void;
}

export function MyWishesPage({ onToast, onUnreadChange }: MyWishesPageProps) {
  const { fetchMyTasks, updateTask, markTaskRead, hasSanta } = useSecretSanta();

  const [selectedDay, setSelectedDay] = useState<number>(
    () => getTodayDecDay() ?? 1
  );
  const [tasks, setTasks] = useState<DecryptedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // Mark unread Santa tasks as read (WhatsApp-style Seen receipt) when viewed
  useEffect(() => {
    const unread = dayTasks.filter(
      (t) => t.createdByRole === 'santa' && !t.readAt
    );
    if (unread.length === 0) return;
    void Promise.all(unread.map((t) => markTaskRead(t.id)))
      .then(() => {
        onUnreadChange?.(0);
      })
      .catch(() => {
        // Ignore transient errors if 005_read_receipts.sql isn't run yet
      });
  }, [dayTasks, markTaskRead, onUnreadChange]);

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
          Tasks assigned to you by your anonymous Secret Santa. Tap the circle
          to mark a task completed or pending.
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
          {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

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
            No task yet for {formatDayLabel(selectedDay)}
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            When your Secret Santa sends a task for {formatDayLabel(selectedDay)},
            it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {dayTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleComplete={handleToggleComplete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
