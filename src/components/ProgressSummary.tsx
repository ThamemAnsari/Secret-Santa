interface ProgressSummaryProps {
  done: number;
  total: number;
  title: string;
  emptyText: string;
}

export function ProgressSummary({
  done,
  total,
  title,
  emptyText,
}: ProgressSummaryProps) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="flex items-center gap-3 sm:gap-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-3.5 sm:p-4 shadow-sm">
      <div
        className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0"
        role="img"
        aria-label={`${pct}% complete`}
      >
        <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r="15.9155"
            fill="none"
            strokeWidth="3.5"
            className="stroke-stone-200 dark:stroke-stone-800"
          />
          <circle
            cx="18"
            cy="18"
            r="15.9155"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={`${pct} 100`}
            className="stroke-[#166534] dark:stroke-emerald-400 motion-safe:transition-all motion-safe:duration-700"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[11px] sm:text-xs font-bold text-stone-800 dark:text-stone-100">
          {pct}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-stone-900 dark:text-stone-100 truncate">
          {title}
        </p>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {total === 0
            ? emptyText
            : `${done} of ${total} ${total === 1 ? 'task' : 'tasks'} completed`}
        </p>
      </div>
    </div>
  );
}