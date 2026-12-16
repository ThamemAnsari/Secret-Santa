import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Flame,
  RefreshCw,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { AngrySantaCard } from '../components/AngrySantaCard';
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

interface MyWishesPageProps {
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onUnreadChange?: (count: number) => void;
}

interface MyTaskCardProps {
  task: DecryptedTask;
  busy: boolean;
  onToggle: (task: DecryptedTask) => void;
  onRequestSwap: (task: DecryptedTask, reason: string) => Promise<void>;
}

const MAX_SWAPS_PER_DAY = 2;

function MyTaskCard({ task, busy, onToggle, onRequestSwap }: MyTaskCardProps) {
  const done = task.completed;
  const [swapOpen, setSwapOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [swapping, setSwapping] = useState(false);

  const swapsLeft = Math.max(0, MAX_SWAPS_PER_DAY - task.swapCount);

  const handleSwapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSwapping(true);
    try {
      await onRequestSwap(task, reason.trim());
      setSwapOpen(false);
      setReason('');
    } finally {
      setSwapping(false);
    }
  };

  return (
    <TicketShell
      done={done}
      body={
        <>
          <p className="text-xs sm:text-sm font-medium text-stone-500 dark:text-stone-400 mb-0.5 sm:mb-1">
            From your Secret Santa
          </p>
          <p
            className={`text-base sm:text-lg leading-normal sm:leading-relaxed whitespace-pre-wrap break-words ${
              done
                ? 'text-stone-500 dark:text-stone-400 line-through decoration-stone-400/60'
                : 'text-stone-900 dark:text-stone-100'
            }`}
          >
            {task.text}
          </p>

          {task.roast?.trim() && (
            <div className="mt-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-3 py-2 text-sm text-stone-800 dark:text-stone-100 flex items-start gap-2">
              <Flame className="w-4 h-4 text-[#B91C1C] dark:text-red-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="font-bold text-[#B91C1C] dark:text-red-300">
                  Santa&apos;s Roast:{' '}
                </span>
                <span className="break-words">{task.roast}</span>
              </div>
            </div>
          )}

          {!done && task.createdByRole === 'santa' && (
            <div className="mt-3 pt-2.5 border-t border-stone-200/70 dark:border-stone-800">
              {task.swapRequested ? (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-3 py-1.5 rounded-xl">
                  <Shuffle className="w-3.5 h-3.5" />
                  Asked Santa for another task ({task.swapCount}/{MAX_SWAPS_PER_DAY} used today)
                </p>
              ) : swapsLeft === 0 ? (
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  No task swaps left for this day ({MAX_SWAPS_PER_DAY}/{MAX_SWAPS_PER_DAY} used)
                </p>
              ) : swapOpen ? (
                <form onSubmit={(e) => void handleSwapSubmit(e)} className="space-y-2.5">
                  <label
                    htmlFor={`swap-reason-${task.id}`}
                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                  >
                    Why do you want another task? (optional, {swapsLeft}{' '}
                    {swapsLeft === 1 ? 'chance' : 'chances'} left)
                  </label>
                  <input
                    id={`swap-reason-${task.id}`}
                    type="text"
                    maxLength={120}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. I'm traveling today / can I get a different one?"
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3 py-2 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={swapping}
                      className="min-h-[44px] px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      {swapping ? 'Sending...' : 'Ask for another task'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSwapOpen(false)}
                      disabled={swapping}
                      className="min-h-[44px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold inline-flex items-center gap-1 hover:bg-stone-50 dark:hover:bg-stone-800"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSwapOpen(true)}
                  disabled={busy}
                  className="min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 text-stone-700 dark:text-stone-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400" />
                  Ask for another task ({swapsLeft} left today)
                </button>
              )}
            </div>
          )}
        </>
      }
      aside={
        <div className="w-full sm:w-auto flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggle(task)}
            disabled={busy}
            aria-pressed={done}
            aria-label={done ? 'Mark as pending' : 'Mark as completed'}
            className={`w-full sm:w-14 min-h-[44px] sm:min-h-0 sm:h-14 rounded-xl sm:rounded-full border-2 inline-flex items-center justify-center gap-2 text-sm font-semibold shadow-sm disabled:opacity-60 active:scale-[0.98] motion-safe:transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-[#166534]/30 ${
              done
                ? 'bg-[#166534] border-[#166534] text-white'
                : 'bg-white dark:bg-stone-950 border-[#166534]/40 text-[#166534] dark:text-emerald-300 hover:border-[#166534]'
            }`}
          >
            <Check className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" strokeWidth={3} />
            <span className="sm:hidden">{done ? 'Done. Tap to undo' : 'Mark as done'}</span>
          </button>
          <span className="hidden sm:block text-xs font-semibold text-stone-600 dark:text-stone-400">
            {done ? 'Done' : 'Mark done'}
          </span>
        </div>
      }
    />
  );
}

export function MyWishesPage({ onToast, onUnreadChange }: MyWishesPageProps) {
  const { fetchMyTasks, updateTask, markTaskRead, hasSanta } = useSecretSanta();

  const [selectedDay, setSelectedDay] = useState<number>(
    () => getTodayDecDay() ?? 1
  );
  const [tasks, setTasks] = useState<DecryptedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const markedRef = useRef<Set<string>>(new Set());

  const loadTasks = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        setTasks(await fetchMyTasks());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load tasks.');
      } finally {
        setLoading(false);
      }
    },
    [fetchMyTasks]
  );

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

    const doneCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const todayDay = getTodayDecDay() ?? 25;
  const missedTasks = useMemo(
    () =>
      tasks.filter((t) => {
        const d = parseDayNumber(t.date);
        return d !== null && d < todayDay && !t.completed;
      }),
    [tasks, todayDay]
  );

  // Mark Santa tasks on the open day as seen, once each.
  useEffect(() => {
    const allUnread = tasks.filter(
      (t) => t.createdByRole === 'santa' && !t.readAt && !markedRef.current.has(t.id)
    );
    const toMark = allUnread.filter((t) => t.date === selectedDayKey);
    if (toMark.length === 0) return;
    toMark.forEach((t) => markedRef.current.add(t.id));

    void Promise.allSettled(toMark.map((t) => markTaskRead(t.id))).then((results) => {
      const seenAt = new Date().toISOString();
      const okIds = new Set<string>();
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') okIds.add(toMark[i].id);
        else markedRef.current.delete(toMark[i].id);
      });
      if (okIds.size > 0) {
        setTasks((prev) =>
          prev.map((t) => (okIds.has(t.id) ? { ...t, readAt: seenAt } : t))
        );
      }
      onUnreadChange?.(allUnread.length - okIds.size);
    });
  }, [tasks, selectedDayKey, markTaskRead, onUnreadChange]);

  const handleToggleComplete = async (task: DecryptedTask) => {
    const next = !task.completed;
    setBusyIds((prev) => new Set(prev).add(task.id));
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: next } : t))
    );
    try {
      await updateTask(task.id, {
        text: task.text,
        date: task.date,
        completed: next,
        swapCount: task.swapCount,
        swapRequested: task.swapRequested,
        swapReason: task.swapReason,
        roast: task.roast,
      });
      onToast(next ? 'Marked as completed!' : 'Marked as pending.', 'success');
    } catch (err) {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: task.completed } : t))
      );
      onToast(
        err instanceof Error ? err.message : 'Failed to update status.',
        'error'
      );
    } finally {
      setBusyIds((prev) => {
        const copy = new Set(prev);
        copy.delete(task.id);
        return copy;
      });
    }
  };

  const handleRequestSwap = async (task: DecryptedTask, reason: string) => {
    if (task.swapCount >= MAX_SWAPS_PER_DAY) {
      onToast('No task swaps left for this day (2/2 used).', 'error');
      return;
    }
    const nextCount = task.swapCount + 1;
    setBusyIds((prev) => new Set(prev).add(task.id));
    try {
      await updateTask(task.id, {
        text: task.text,
        date: task.date,
        completed: task.completed,
        swapCount: nextCount,
        swapRequested: true,
        swapReason: reason || undefined,
        roast: task.roast,
      });
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                swapCount: nextCount,
                swapRequested: true,
                swapReason: reason || undefined,
              }
            : t
        )
      );
      onToast(
        `Asked your Santa for another task! (${MAX_SWAPS_PER_DAY - nextCount} left today)`,
        'success'
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to request another task.',
        'error'
      );
    } finally {
      setBusyIds((prev) => {
        const copy = new Set(prev);
        copy.delete(task.id);
        return copy;
      });
    }
  };

  const dayDone = dayTasks.length > 0 && dayTasks.every((t) => t.completed);
  const seenBySanta = dayTasks.some((t) => t.createdByRole === 'santa' && t.readAt);

  return (
    <section aria-labelledby="wishes-heading" className="space-y-5 sm:space-y-6">
      <header className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="wishes-heading"
              className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100"
            >
              My tasks
            </h2>
            <span
              className={`inline-block mt-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                hasSanta
                  ? 'bg-emerald-100 text-[#166534] dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
              }`}
            >
              {hasSanta ? 'Santa linked' : 'Waiting for your Santa'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loadTasks()}
            disabled={loading}
            aria-label="Refresh my tasks"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <p className="text-sm text-stone-600 dark:text-stone-400 max-w-prose">
          Each day your anonymous Secret Santa sends you one task. Mark it done
          when you have finished it.
        </p>
      </header>

      <ProgressSummary
        done={doneCount}
        total={tasks.length}
        title="Your progress"
        emptyText="Your first task will show up here."
      />

      <AngrySantaCard missedTasks={missedTasks} />

      <DaySelector
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        daysWithTasks={daysWithTasks}
      />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-lg font-bold text-stone-800 dark:text-stone-200">
          {formatDayLabel(selectedDay)}
        </h3>
        {seenBySanta && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-300">
            <CheckCheck className="w-3.5 h-3.5" />
            Santa can see you opened it
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-4 text-sm text-[#B91C1C] dark:text-red-300"
        >
          <span>{error} Check your connection and try again.</span>
          <button
            type="button"
            onClick={() => void loadTasks()}
            className="min-h-[44px] px-4 rounded-xl bg-[#B91C1C] text-white font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#B91C1C]"
          >
            Try again
          </button>
        </div>
      )}

      <div aria-live="polite">
        {loading ? (
          <div className="h-36 sm:h-28 rounded-2xl bg-white/70 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 animate-pulse" />
        ) : dayTasks.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-stone-300 dark:border-stone-700 bg-white/60 dark:bg-stone-900/60 px-5 py-8 sm:p-8 text-center space-y-2">
            <Sparkles className="w-9 h-9 mx-auto text-amber-500" />
            <p className="text-base font-semibold text-stone-800 dark:text-stone-200">
              {hasSanta
                ? `Nothing for ${formatDayLabel(selectedDay)} yet`
                : 'Your Secret Santa has not been matched yet'}
            </p>
            <p className="text-sm text-stone-600 dark:text-stone-400 max-w-sm mx-auto">
              {hasSanta
                ? 'Check back later. Your task will appear here as soon as it is sent.'
                : 'Once you are matched, your daily tasks will show up here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {dayDone && (
              <p className="rounded-xl bg-emerald-100 dark:bg-emerald-950 text-[#166534] dark:text-emerald-300 px-4 py-2.5 text-sm font-semibold">
                Nice work. {formatDayLabel(selectedDay)} is done.
              </p>
            )}
            {dayTasks.map((task) => (
              <MyTaskCard
                key={task.id}
                task={task}
                busy={busyIds.has(task.id)}
                onToggle={handleToggleComplete}
                onRequestSwap={handleRequestSwap}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}