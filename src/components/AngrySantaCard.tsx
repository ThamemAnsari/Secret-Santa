import { Flame } from 'lucide-react';
import { formatDayLabel, parseDayNumber } from '../lib/dates';
import type { DecryptedTask } from '../types';

interface AngrySantaCardProps {
  missedTasks: DecryptedTask[];
}

export function AngrySantaCard({ missedTasks }: AngrySantaCardProps) {
  if (missedTasks.length === 0) return null;

  const roasts = missedTasks.filter((t) => Boolean(t.roast?.trim()));

  return (
    <div
      role="alert"
      className="rounded-2xl bg-gradient-to-br from-red-50 via-amber-50 to-red-100/70 dark:from-red-950/60 dark:via-stone-900 dark:to-red-950/40 border-2 border-[#B91C1C]/40 dark:border-red-800/70 p-4 sm:p-5 shadow-md"
    >
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        {/* Funny Angry Santa SVG */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 120 120"
          aria-hidden="true"
          className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 drop-shadow-sm"
        >
          {/* Red Hat */}
          <path d="M24 44 C26 14, 78 10, 96 34 L104 44 Z" fill="#B91C1C" />
          <circle cx="102" cy="40" r="8" fill="#FFF8F0" />
          <rect x="20" y="40" width="80" height="12" rx="6" fill="#FFF8F0" />
          {/* Face */}
          <circle cx="60" cy="68" r="28" fill="#FDBA74" />
          {/* Angry red cheeks */}
          <circle cx="42" cy="72" r="5" fill="#EF4444" fillOpacity="0.45" />
          <circle cx="78" cy="72" r="5" fill="#EF4444" fillOpacity="0.45" />
          {/* White Beard */}
          <path
            d="M32 72 C32 104, 88 104, 88 72 C80 78, 40 78, 32 72 Z"
            fill="#FFFFFF"
          />
          {/* Furrowed Angry Eyebrows */}
          <path
            d="M40 57 L54 63"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M80 57 L66 63"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Eyes */}
          <circle cx="48" cy="65" r="3.5" fill="#1C1917" />
          <circle cx="72" cy="65" r="3.5" fill="#1C1917" />
          {/* Grumpy Moustache & Frown */}
          <path
            d="M44 76 Q52 70 60 76 Q68 70 76 76"
            fill="none"
            stroke="#E7E5E4"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M52 84 Q60 78 68 84"
            fill="none"
            stroke="#7F1D1D"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Steam puffs */}
          <path
            d="M16 48 Q10 38 18 32"
            fill="none"
            stroke="#EF4444"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M104 48 Q110 38 102 32"
            fill="none"
            stroke="#EF4444"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
          <div>
            <p className="text-base sm:text-lg font-extrabold text-[#B91C1C] dark:text-red-300">
              Santa is NOT happy!
            </p>
            <p className="text-sm text-stone-700 dark:text-stone-300">
              You still have {missedTasks.length} unfinished{' '}
              {missedTasks.length === 1 ? 'task' : 'tasks'} from earlier{' '}
              {missedTasks.length === 1 ? 'day' : 'days'}. Finish them before
              you land on the Naughty List!
            </p>
          </div>

          {roasts.length > 0 && (
            <div className="space-y-1.5 pt-1 text-left">
              {roasts.map((t) => {
                const d = parseDayNumber(t.date);
                return (
                  <div
                    key={t.id}
                    className="rounded-xl bg-white/90 dark:bg-stone-950/80 border border-red-200 dark:border-red-900/60 px-3 py-2 text-sm text-stone-800 dark:text-stone-100 flex items-start gap-2"
                  >
                    <Flame className="w-4 h-4 text-[#B91C1C] dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-bold text-[#B91C1C] dark:text-red-300">
                        Santa&apos;s Roast{d ? ` (${formatDayLabel(d)})` : ''}:{' '}
                      </span>
                      <span className="break-words">{t.roast}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
