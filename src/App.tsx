import { useEffect, useRef, useState } from 'react';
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

const THEME_KEY = 'secret-santa-theme';

function getInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Storage can be unavailable (private mode); fall through to system setting.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function StatusScreen({
  title,
  children,
  pulse,
}: {
  title: string;
  children?: React.ReactNode;
  pulse?: boolean;
}) {
  return (
    <div className="min-h-screen bg-[#FFF8F0] dark:bg-stone-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 shadow-md text-center space-y-3">
        <div
          className={`w-12 h-12 mx-auto rounded-2xl bg-[#B91C1C] text-white flex items-center justify-center ${
            pulse ? 'motion-safe:animate-pulse' : ''
          }`}
        >
          <Gift className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-stone-900 dark:text-stone-100">{title}</h1>
        {children}
      </div>
    </div>
  );
}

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
  const [darkMode, setDarkMode] = useState(getInitialDarkMode);
  const [unreadSantaTasksCount, setUnreadSantaTasksCount] = useState(0);
  const checkedRef = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors.
    }
  }, [darkMode]);

  // Check for Santa tasks once per unlock. The banner in Layout covers pending
  // tasks, so a toast only appears for brand-new ones.
  useEffect(() => {
    if (!isUnlocked || profile?.must_change_password) {
      checkedRef.current = false;
      return;
    }
    if (checkedRef.current) return;
    checkedRef.current = true;

    fetchMyTasks()
      .then((list) => {
        const fromSanta = list.filter((t) => t.createdByRole === 'santa');
        const unread = fromSanta.filter((t) => !t.readAt);
        const pending = fromSanta.filter((t) => !t.completed);
        setUnreadSantaTasksCount(unread.length > 0 ? unread.length : pending.length);
        if (unread.length > 0) {
          addToast(
            `You have ${unread.length} new ${unread.length === 1 ? 'task' : 'tasks'} from your Secret Santa!`,
            'info'
          );
        }
      })
      .catch(() => {
        checkedRef.current = false; // allow a retry on the next render cycle
      });
  }, [isUnlocked, profile?.must_change_password, fetchMyTasks, addToast]);

  if (!isSupabaseConfigured) {
    return (
      <StatusScreen title="Supabase is not configured">
        <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed text-left">
          Copy{' '}
          <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">.env.example</code>{' '}
          to <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">.env</code>,
          then set{' '}
          <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">VITE_SUPABASE_URL</code>{' '}
          and{' '}
          <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800">VITE_SUPABASE_ANON_KEY</code>.
          Restart the dev server afterwards.
        </p>
      </StatusScreen>
    );
  }

  if (authLoading) {
    return (
      <StatusScreen title="Loading Secret Santa..." pulse>
        <p className="text-sm text-stone-600 dark:text-stone-400">Just a moment.</p>
      </StatusScreen>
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