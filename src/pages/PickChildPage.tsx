import { useCallback, useEffect, useState } from 'react';
import { Gift, RefreshCw } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useSecretSanta } from '../hooks/useSecretSanta';
import type { AvailableChild } from '../types';

interface PickChildPageProps {
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function PickChildPage({ onToast }: PickChildPageProps) {
  const { fetchAvailableChildren, pickChild } = useSecretSanta();
  const [children, setChildren] = useState<AvailableChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedChild, setSelectedChild] = useState<AvailableChild | null>(
    null
  );
  const [picking, setPicking] = useState(false);

  const loadChildren = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAvailableChildren();
      setChildren(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load available children.'
      );
    } finally {
      setLoading(false);
    }
  }, [fetchAvailableChildren]);

  useEffect(() => {
    void loadChildren();
  }, [loadChildren]);

  const handleConfirmPick = async () => {
    if (!selectedChild) return;
    setPicking(true);
    try {
      await pickChild(selectedChild);
      onToast(`You picked ${selectedChild.nickname}! Now add daily tasks for them.`, 'success');
      setSelectedChild(null);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Could not pick this child.',
        'error'
      );
    } finally {
      setPicking(false);
    }
  };

  return (
    <section aria-labelledby="pick-heading" className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-[#B91C1C] dark:bg-red-950 dark:text-red-300 text-xs font-bold mb-2">
            Step 1 of 2
          </span>
          <h2
            id="pick-heading"
            className="text-2xl font-bold text-stone-900 dark:text-stone-100"
          >
            Pick my child
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Choose one person to be Secret Santa for. After picking, you can add
            daily tasks for them.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadChildren()}
          disabled={loading}
          aria-label="Refresh available children"
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center justify-center shrink-0 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-4 text-sm text-[#B91C1C] dark:text-red-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 rounded-2xl bg-white/70 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 animate-pulse p-5"
            />
          ))}
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-8 text-center space-y-2 shadow-sm">
          <Gift className="w-10 h-10 mx-auto text-stone-400" />
          <p className="text-base font-semibold text-stone-800 dark:text-stone-200">
            No children available right now
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Either everyone has been picked or no other participants have signed
            up yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {children.map((child) => (
            <div
              key={child.id}
              className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 p-5 shadow-sm flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/50 text-[#B91C1C] dark:text-red-400 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                    {child.nickname}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Waiting for a Santa
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedChild(child)}
                className="w-full min-h-[44px] rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#166534]"
              >
                Pick
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(selectedChild)}
        title={`Pick ${selectedChild?.nickname ?? ''}?`}
        description="This is permanent. You will become their Secret Santa and cannot change your pick later."
        confirmLabel="Confirm Pick"
        loading={picking}
        onConfirm={() => void handleConfirmPick()}
        onCancel={() => setSelectedChild(null)}
      />
    </section>
  );
}
