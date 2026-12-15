import { useState } from 'react';
import { CheckCircle2, Circle, Sparkles } from 'lucide-react';
import type { DecryptedTask } from '../types';

interface TaskCardProps {
  task: DecryptedTask;
  onToggleComplete: (task: DecryptedTask) => Promise<void>;
}

export function TaskCard({ task, onToggleComplete }: TaskCardProps) {
  const [toggling, setToggling] = useState(false);

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggleComplete(task);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-stone-900 border border-amber-300/90 dark:border-amber-800/70 p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => void handleToggle()}
          disabled={toggling}
          aria-label={
            task.completed ? 'Mark as not completed' : 'Mark as completed'
          }
          aria-pressed={task.completed}
          className="min-w-[44px] min-h-[44px] -ml-2 -mt-1 flex items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#166534] shrink-0"
        >
          {task.completed ? (
            <CheckCircle2 className="w-6 h-6 text-[#166534] dark:text-emerald-400" />
          ) : (
            <Circle className="w-6 h-6" />
          )}
        </button>

        <div className="flex-1 min-w-0 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <Sparkles className="w-3 h-3" />
              From your Santa
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                task.completed
                  ? 'bg-emerald-100 text-[#166534] dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
              }`}
            >
              {task.completed ? 'Completed' : 'Pending'}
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
    </div>
  );
}
