import { DEC_DAYS, getTodayDecDay } from '../lib/dates';

interface DaySelectorProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  daysWithTasks: Set<number>;
}

export function DaySelector({
  selectedDay,
  onSelectDay,
  daysWithTasks,
}: DaySelectorProps) {
  const today = getTodayDecDay();

  return (
    <div aria-label="December day selector">
      {/* Mobile: horizontal snap-scrolling row of day chips */}
      <div className="md:hidden flex gap-2 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar -mx-4 px-4">
        {DEC_DAYS.map((day) => {
          const isSelected = day === selectedDay;
          const hasTasks = daysWithTasks.has(day);
          const isToday = day === today;

          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              aria-pressed={isSelected}
              aria-label={`December ${day}${hasTasks ? ', has wishes' : ''}${isToday ? ', today' : ''}`}
              className={`snap-start shrink-0 min-w-[54px] min-h-[48px] px-3 py-1.5 rounded-2xl flex flex-col items-center justify-center border transition-all focus:outline-none focus:ring-2 focus:ring-[#B91C1C] ${
                isSelected
                  ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-md'
                  : isToday
                    ? 'bg-amber-50 text-stone-900 border-amber-400 dark:bg-amber-950/40 dark:text-amber-100 dark:border-amber-600'
                    : 'bg-white text-stone-800 border-stone-200 hover:border-stone-300 dark:bg-stone-900 dark:text-stone-200 dark:border-stone-800'
              }`}
            >
              <span className="text-[10px] uppercase tracking-wider opacity-75">
                Dec
              </span>
              <span className="text-sm font-bold leading-tight">{day}</span>
              <span className="h-1.5 flex items-center justify-center mt-0.5">
                {hasTasks && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-amber-300' : 'bg-[#166534] dark:bg-emerald-400'
                    }`}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Desktop (md+): 7-column calendar grid */}
      <div className="hidden md:grid grid-cols-7 gap-2">
        {DEC_DAYS.map((day) => {
          const isSelected = day === selectedDay;
          const hasTasks = daysWithTasks.has(day);
          const isToday = day === today;

          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              aria-pressed={isSelected}
              aria-label={`December ${day}${hasTasks ? ', has wishes' : ''}${isToday ? ', today' : ''}`}
              className={`min-h-[54px] p-2 rounded-2xl border flex flex-col items-center justify-between transition-all focus:outline-none focus:ring-2 focus:ring-[#B91C1C] ${
                isSelected
                  ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-md'
                  : isToday
                    ? 'bg-amber-50 text-stone-900 border-amber-400 ring-1 ring-amber-300 dark:bg-amber-950/40 dark:text-amber-100 dark:border-amber-600'
                    : 'bg-white text-stone-800 border-stone-200 hover:border-red-300 hover:bg-red-50/40 dark:bg-stone-900 dark:text-stone-200 dark:border-stone-800 dark:hover:border-stone-700'
              }`}
            >
              <div className="w-full flex items-center justify-between text-[11px]">
                <span className="opacity-70">Dec</span>
                {isToday && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-semibold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-200 text-amber-900 dark:bg-amber-800 dark:text-amber-100'
                    }`}
                  >
                    Today
                  </span>
                )}
              </div>
              <div className="w-full flex items-center justify-between mt-1">
                <span className="text-base font-bold">{day}</span>
                {hasTasks && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-amber-300' : 'bg-[#166534] dark:bg-emerald-400'
                    }`}
                    title="Has wishes"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
