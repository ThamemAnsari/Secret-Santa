import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Edit2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { DecryptedTask } from '../types';

interface TaskCardProps {
  task: DecryptedTask;
  onEdit: (task: DecryptedTask, newText: string) => Promise<void>;
  onToggleComplete: (task: DecryptedTask) => Promise<void>;
  onRequestDelete: (task: DecryptedTask) => void;
}

export function TaskCard({
  task,
  onEdit,
  onToggleComplete,
  onRequestDelete,
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(task.text);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setDraftText(task.text);
  }, [task.text]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onEdit(task, trimmed);
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggleComplete(task);
    } finally {
      setToggling(false);
    }
  };

  const isFromSanta = task.createdByRole === 'santa';

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-stone-900 border p-4 shadow-sm transition-shadow hover:shadow-md ${
        isFromSanta
          ? 'border-amber-300/90 dark:border-amber-800/70'
          : 'border-stone-200/80 dark:border-stone-800'
      }`}
    >
      {isEditing ? (
        <form onSubmit={handleSave} className="space-y-3">
          <label htmlFor={`edit-task-${task.id}`} className="sr-only">
            Edit task
          </label>
          <textarea
            id={`edit-task-${task.id}`}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            rows={2}
            required
            className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-[#FFF8F0] dark:bg-stone-950 px-3 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setDraftText(task.text);
              }}
              disabled={saving}
              className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-sm font-medium inline-flex items-center gap-1.5 hover:bg-stone-50 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !draftText.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#166534]"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-2">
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
              {isFromSanta && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  <Sparkles className="w-3 h-3" />
                  From your Santa
                </span>
              )}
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
            <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
              {task.hasSantaKey
                ? 'Encrypted for you & your Santa'
                : 'Encrypted for you (waiting for a Santa)'}
            </p>
          </div>

          {!isFromSanta && (
            <div className="flex items-center gap-1 shrink-0 -mr-2 -mt-1">
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                aria-label="Edit task"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:hover:text-stone-200 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(task)}
                aria-label="Delete task"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-400 hover:text-[#B91C1C] hover:bg-red-50 dark:hover:bg-red-950/40 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
