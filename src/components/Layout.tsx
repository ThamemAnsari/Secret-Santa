import React from 'react';
import {
  Bell,
  CheckSquare,
  Gift,
  LogOut,
  Moon,
  Sun,
  UserCheck,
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
  {
    id: 'child',
    label: 'My Child',
    icon: UserCheck,
  },
  {
    id: 'tasks',
    label: 'My Tasks',
    icon: CheckSquare,
  },
];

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
  return (
    <div className="min-h-screen bg-[#FFF8F0] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col">
      {/* Sticky top header (mobile & desktop) */}
      <header className="sticky top-0 z-30 bg-[#FFF8F0]/95 dark:bg-stone-950/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold leading-tight truncate">
                Secret Santa
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                Hi, {nickname}
              </p>
            </div>
          </div>

          {/* Desktop 2-tab pill switcher */}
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
                  className={`min-h-[40px] px-4 rounded-xl flex items-center gap-2 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#B91C1C] ${
                    isActive
                      ? 'bg-[#B91C1C] text-white shadow-sm'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-stone-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Log out"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 min-w-0 pb-28 md:pb-12">
        <div className="max-w-3xl mx-auto px-4 py-5 md:py-8 space-y-5">
          {unreadSantaTasksCount > 0 && activeTab !== 'tasks' && (
            <button
              type="button"
              onClick={() => onTabChange('tasks')}
              className="w-full rounded-2xl bg-amber-100 hover:bg-amber-200/80 dark:bg-amber-950/80 dark:hover:bg-amber-900/80 border border-amber-300 dark:border-amber-700 px-4 py-3 text-left flex items-center justify-between gap-3 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-950 dark:text-amber-100">
                    You have {unreadSantaTasksCount} new{' '}
                    {unreadSantaTasksCount === 1 ? 'task' : 'tasks'} from your Secret Santa!
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    Tap here to open My Tasks and complete it.
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-bold text-[#B91C1C] dark:text-amber-200">
                View →
              </span>
            </button>
          )}
          {children}
        </div>
      </main>

      {/* Mobile fixed 2-tab bottom bar */}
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
                className={`min-h-[56px] py-1.5 px-2 flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#B91C1C] ${
                  isActive
                    ? 'text-[#B91C1C] dark:text-red-400'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
