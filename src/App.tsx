import { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { SecretSantaProvider, useSecretSanta } from './hooks/useSecretSanta';
import { useToast } from './hooks/useToast';
import { isSupabaseConfigured } from './lib/supabase';
import { AuthPage } from './pages/AuthPage';
import { ChildsWishesPage } from './pages/ChildsWishesPage';
import { MyWishesPage } from './pages/MyWishesPage';
import { PickChildPage } from './pages/PickChildPage';
import type { TabId } from './types';

function AppShell() {
  const {
    session,
    authLoading,
    profile,
    isUnlocked,
    myPick,
    fetchMyTasks,
    signOut,
  } = useSecretSanta();
  const { toasts, addToast, dismissToast } = useToast();
  const [activeTab, setActiveTab] = useState<TabId>('child');
  const [darkMode, setDarkMode] = useState(false);
  const [unreadSantaTasksCount, setUnreadSantaTasksCount] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!isUnlocked || profile?.must_change_password) return;
    let active = true;
    fetchMyTasks()
      .then((list) => {
        if (!active) return;
        const unread = list.filter(
          (t) => t.createdByRole === 'santa' && !t.readAt
        );
        const pending = list.filter(
          (t) => t.createdByRole === 'santa' && !t.completed
        );
        setUnreadSantaTasksCount(unread.length > 0 ? unread.length : pending.length);
        if (unread.length > 0) {
          addToast(
            `You have ${unread.length} new ${unread.length === 1 ? 'task' : 'tasks'} from your Secret Santa!`,
            'info'
          );
        } else if (pending.length > 0) {
          addToast(
            `You have ${pending.length} pending ${pending.length === 1 ? 'task' : 'tasks'} from your Secret Santa.`,
            'info'
          );
        }
      })
      .catch(() => {
        // Ignore transient fetch errors on initial check
      });
    return () => {
      active = false;
    };
  }, [isUnlocked, profile?.must_change_password, fetchMyTasks, addToast]);

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-red-200 p-6 shadow-md space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center">
            <Gift className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-stone-900">
            Supabase Not Configured
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            Copy <code className="px-1.5 py-0.5 rounded bg-stone-100">.env.example</code> to{' '}
            <code className="px-1.5 py-0.5 rounded bg-stone-100">.env</code> and set{' '}
            <code className="px-1.5 py-0.5 rounded bg-stone-100">VITE_SUPABASE_URL</code> and{' '}
            <code className="px-1.5 py-0.5 rounded bg-stone-100">VITE_SUPABASE_ANON_KEY</code>.
          </p>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] dark:bg-stone-950 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-stone-600 dark:text-stone-300">
          <div className="w-12 h-12 rounded-2xl bg-[#B91C1C] text-white flex items-center justify-center animate-pulse">
            <Gift className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium">Loading Secret Santa...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <AuthPage mode="auth" onToast={addToast} />
      </>
    );
  }

  if (!isUnlocked) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <AuthPage mode="unlock" onToast={addToast} />
      </>
    );
  }

  if (profile?.must_change_password) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <AuthPage mode="change-password" onToast={addToast} />
      </>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <Layout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        nickname={profile?.nickname ?? 'Participant'}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        unreadSantaTasksCount={unreadSantaTasksCount}
        onSignOut={() => void signOut()}
      >
        {activeTab === 'child' ? (
          myPick ? (
            <ChildsWishesPage onToast={addToast} />
          ) : (
            <PickChildPage onToast={addToast} />
          )
        ) : (
          <MyWishesPage
            onToast={addToast}
            onUnreadChange={setUnreadSantaTasksCount}
          />
        )}
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <SecretSantaProvider>
      <AppShell />
    </SecretSantaProvider>
  );
}
