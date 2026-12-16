import { useEffect, useRef } from 'react';
import { getTodayDecDay } from '../lib/dates';

interface DaySelectorProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  daysWithTasks: Set<number>;
  /** Number of days in the calendar. Change if your calendar is not 1-25. */
  totalDays?: number;
}

/**
 * Advent-style day strip. Swipes sideways on phones (with snap and edge fade),
 * wraps into a grid from `sm` up. Arrow keys move between days.
 */
export function DaySelector({
  selectedDay,
  onSelectDay,
  daysWithTasks,
  totalDays = 25,
}: DaySelectorProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const today = getTodayDecDay();
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-day="${selectedDay}"]`
    );
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: reduce ? 'auto' : 'smooth',
    });
  }, [selectedDay]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = Math.min(totalDays, Math.max(1, selectedDay + step));
    onSelectDay(next);
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus()
    );
  };

  return (
    <nav aria-label="Choose a day" className="-mx-4 sm:mx-0">
      <div
        ref={listRef}
        onKeyDown={handleKeyDown}
        className="flex gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap snap-x snap-mandatory sm:snap-none px-4 sm:px-0 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {days.map((day) => {
          const selected = day === selectedDay;
          const isToday = day === today;
          const hasTask = daysWithTasks.has(day);
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              onClick={() => onSelectDay(day)}
              aria-pressed={selected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`December ${day}${isToday ? ', today' : ''}${
                hasTask ? ', has a task' : ''
              }`}
              className={`snap-center shrink-0 w-14 min-h-[64px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 motion-safe:transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#166534] dark:focus-visible:ring-offset-stone-950 ${
                selected
                  ? 'bg-[#166534] border-[#166534] text-white shadow-md'
                  : isToday
                    ? 'bg-white dark:bg-stone-900 border-[#B91C1C] text-stone-900 dark:text-stone-100'
                    : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200 hover:border-stone-400'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  selected ? 'text-emerald-100' : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {isToday ? 'Today' : 'Dec'}
              </span>
              <span className="text-lg font-bold leading-none">{day}</span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  hasTask
                    ? selected
                      ? 'bg-amber-300'
                      : 'bg-amber-500'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}