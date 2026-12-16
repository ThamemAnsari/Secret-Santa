import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckSquare,
  Gift,
  LogOut,
  Moon,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import type { TabId } from '../types';

interface LayoutProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  nickname: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  unreadSantaTasksCount: number;
  onSignOut: () => void;
  children: React.ReactNode;
}

const TABS: { id: TabId; label: string; icon: typeof Gift }[] = [
  { id: 'child', label: 'My Child', icon: UserCheck },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
];

function CountBadge({ count, className = '' }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold leading-none ring-2 ring-[#FFF8F0] dark:ring-stone-950 ${className}`}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

export function Layout({
  activeTab,
  onTabChange,
  nickname,
  darkMode,
  onToggleDarkMode,
  unreadSantaTasksCount,
  onSignOut,
  children,
}: LayoutProps) {
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [dismissedAtCount, setDismissedAtCount] = useState<number | null>(null);

  // Return to the top whenever the tab changes.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  // A single tap on log out asks for confirmation, and resets after 4 seconds.
  useEffect(() => {
    if (!confirmingSignOut) return;
    const timer = window.setTimeout(() => setConfirmingSignOut(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmingSignOut]);

  const showBanner =
    unreadSantaTasksCount > 0 &&
    activeTab !== 'tasks' &&
    dismissedAtCount !== unreadSantaTasksCount;

  return (
    <div className="min-h-screen bg-[#FFF8F0] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#B91C1C] focus:text-white focus:font-semibold"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 bg-[#FFF8F0]/95 dark:bg-stone-950/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800">
        {/* Candy-cane stripe */}
        <div
          aria-hidden="true"
          className="h-1 bg-[repeating-linear-gradient(45deg,#B91C1C_0_10px,#FFF8F0_10px_20px)] dark:bg-[repeating-linear-gradient(45deg,#B91C1C_0_10px,#1c1917_10px_20px)]"
        />
        <div className="max-w-3xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold leading-tight truncate">
                Secret Santa
              </h1>
              <p className="text-xs text-stone-600 dark:text-stone-400 truncate">
                Hi, {nickname}
              </p>
            </div>
          </div>

          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-1 p-1 rounded-2xl bg-stone-200/70 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[40px] px-4 rounded-xl flex items-center gap-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] ${
                    isActive
                      ? 'bg-[#B91C1C] text-white shadow-sm'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-stone-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.id === 'tasks' && !isActive && (
                    <CountBadge count={unreadSantaTasksCount} />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            {confirmingSignOut ? (
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#B91C1C] dark:focus-visible:ring-offset-stone-950"
              >
                <LogOut className="w-4 h-4" />
                Log out?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingSignOut(true)}
                aria-label="Log out"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 min-w-0 pb-28 md:pb-12 focus:outline-none"
      >
        <div className="max-w-3xl mx-auto px-4 py-5 md:py-8 space-y-5">
          {showBanner && (
            <div
              role="status"
              className="flex items-stretch rounded-2xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 shadow-sm overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onTabChange('tasks')}
                className="flex-1 min-w-0 flex items-center gap-3 px-3.5 py-3 text-left hover:bg-amber-200/70 dark:hover:bg-amber-900/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B91C1C]"
              >
                <span className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-amber-950 dark:text-amber-100">
                    {unreadSantaTasksCount}{' '}
                    {unreadSantaTasksCount === 1 ? 'task is' : 'tasks are'} waiting from
                    your Secret Santa
                  </span>
                  <span className="block text-xs text-amber-900 dark:text-amber-300">
                    Open My Tasks to see {unreadSantaTasksCount === 1 ? 'it' : 'them'}.
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDismissedAtCount(unreadSantaTasksCount)}
                aria-label="Dismiss reminder"
                className="min-w-[44px] flex items-center justify-center text-amber-900 dark:text-amber-200 hover:bg-amber-200/70 dark:hover:bg-amber-900/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B91C1C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {children}
        </div>
      </main>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[60px] py-1.5 px-2 flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B91C1C] ${
                  isActive
                    ? 'text-[#B91C1C] dark:text-red-400'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <span
                  className={`relative px-5 py-1 rounded-full transition-colors ${
                    isActive ? 'bg-[#B91C1C]/10 dark:bg-red-400/15' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.id === 'tasks' && !isActive && (
                    <CountBadge
                      count={unreadSantaTasksCount}
                      className="absolute -top-1 right-2"
                    />
                  )}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}