import type { ReactNode } from 'react';

interface TicketShellProps {
  done: boolean;
  editing?: boolean;
  body: ReactNode;
  aside?: ReactNode;
}

/**
 * Ticket-style card. On phones it stacks: stripe on top, content, then a
 * full-width action bar below an inset dashed tear line (actions share the
 * row equally and are at least 44px tall). From `sm` up it becomes a
 * side-by-side ticket with a vertical tear line.
 */
export function TicketShell({ done, editing, body, aside }: TicketShellProps) {
  return (
    <article
      className={`flex flex-col sm:flex-row overflow-hidden rounded-2xl border shadow-sm motion-safe:transition-colors ${
        editing
          ? 'border-[#166534]/60 ring-2 ring-[#166534]/30 bg-white dark:bg-stone-900'
          : done
            ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30'
            : 'border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900'
      }`}
    >
      {/* Status stripe */}
      <div
        aria-hidden="true"
        className={`h-1.5 sm:h-auto sm:w-1.5 shrink-0 ${
          done ? 'bg-[#166534]' : 'bg-amber-400'
        }`}
      />

      {/* Content */}
      <div className="flex-1 min-w-0 px-4 pt-3.5 pb-4 sm:p-5">{body}</div>

      {/* Actions */}
      {aside && (
        <div
          className={[
            'relative',
            // Mobile: equal-width action row, comfortable tap targets
            'grid grid-flow-col auto-cols-fr gap-2 px-3 py-3 [&>*]:min-h-11',
            // Inset dashed tear line (doesn't touch the card edges)
            "before:absolute before:inset-x-4 before:top-0 before:border-t-2 before:border-dashed before:border-stone-200 dark:before:border-stone-700",
            // sm+: vertical column with a vertical tear line
            'sm:flex sm:flex-col sm:items-center sm:justify-center sm:gap-2 sm:px-6 sm:py-5 sm:[&>*]:min-h-0',
            'sm:before:inset-x-auto sm:before:inset-y-4 sm:before:left-0 sm:before:top-auto sm:before:border-t-0 sm:before:border-l-2',
          ].join(' ')}
        >
          {aside}
        </div>
      )}
    </article>
  );
}