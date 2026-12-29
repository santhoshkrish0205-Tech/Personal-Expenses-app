import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS, createDemoTransactions } from './constants/defaults';
import {
  loadInitialData,
  saveCategories,
  saveSettings,
  saveTransactions,
} from './db/storage';
import type { AppSettings, Category, TabKey, Transaction } from './types';
import { AnalyticsView } from './components/AnalyticsView';
import { BottomNav } from './components/BottomNav';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { QuickAddSheet } from './components/QuickAddSheet';
import { SettingsView } from './components/SettingsView';

const PAGE_TITLES: Record<TabKey, { title: string; subtitle: string }> = {
  home: { title: 'Copper Ledger', subtitle: 'Your monthly spending pace' },
  analytics: { title: 'Analytics', subtitle: 'Trends & category budgets' },
  history: { title: 'History', subtitle: 'Search & filter every entry' },
  settings: { title: 'Settings', subtitle: 'Preferences & local backups' },
};

interface ToastState {
  id: number;
  message: string;
  tone: 'default' | 'error';
  undoTx?: Transaction;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [storageEngine, setStorageEngine] = useState<'indexeddb' | 'localstorage'>('indexeddb');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Hydrate locally stored state on mount
  useEffect(() => {
    let active = true;
    loadInitialData().then((snapshot) => {
      if (!active) return;
      setTransactions(snapshot.transactions);
      setCategories(snapshot.categories);
      setSettings(snapshot.settings);
      setStorageEngine(snapshot.storageEngine);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync theme class & browser theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', settings.theme === 'light' ? '#F6F2EA' : '#12110F');
    }
  }, [settings.theme]);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'error' = 'default', undoTx?: Transaction) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, tone, undoTx });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, undoTx ? 4500 : 2800);
    },
    []
  );

  const hasDemoData = useMemo(
    () => transactions.some((tx) => tx.isDemo),
    [transactions]
  );

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      void saveSettings(next);
      return next;
    });
  }, []);

  const handleSaveTransaction = useCallback(
    (draft: Omit<Transaction, 'id'>, existingId?: string) => {
      setTransactions((prev) => {
        let next: Transaction[];
        if (existingId) {
          next = prev.map((tx) => (tx.id === existingId ? { ...draft, id: existingId } : tx));
        } else {
          const newId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          next = [{ ...draft, id: newId }, ...prev];
        }
        void saveTransactions(next);
        return next;
      });
      showToast(existingId ? 'Entry updated.' : `${draft.type === 'income' ? 'Income' : 'Expense'} saved.`);
    },
    [showToast]
  );

  const handleDeleteTransaction = useCallback(
    (tx: Transaction) => {
      setTransactions((prev) => {
        const next = prev.filter((item) => item.id !== tx.id);
        void saveTransactions(next);
        return next;
      });
      const label = tx.note.trim() || categories.find((c) => c.id === tx.categoryId)?.name || 'Entry';
      showToast(`Deleted "${label}"`, 'default', tx);
    },
    [categories, showToast]
  );

  const handleUndoDelete = useCallback(() => {
    if (!toast?.undoTx) return;
    const restore = toast.undoTx;
    setTransactions((prev) => {
      if (prev.some((t) => t.id === restore.id)) return prev;
      const next = [restore, ...prev];
      void saveTransactions(next);
      return next;
    });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, [toast]);

  const handleCreateCategory = useCallback((draft: Omit<Category, 'id'>): Category => {
    const slug = draft.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const created: Category = {
      ...draft,
      id: `${slug || 'custom'}-${Date.now().toString(36)}`,
    };
    setCategories((prev) => {
      const next = [...prev, created];
      void saveCategories(next);
      return next;
    });
    return created;
  }, []);

  const handleUpdateCategoryBudget = useCallback(
    (categoryId: string, limit: number) => {
      setCategories((prev) => {
        const next = prev.map((c) => (c.id === categoryId ? { ...c, monthlyBudget: limit } : c));
        void saveCategories(next);
        return next;
      });
      showToast('Category limit updated.');
    },
    [showToast]
  );

  const handleDeleteCategory = useCallback(
    (categoryId: string) => {
      setCategories((prev) => {
        const next = prev.filter((c) => c.id !== categoryId);
        void saveCategories(next);
        return next;
      });
      showToast('Category removed.');
    },
    [showToast]
  );

  const handleClearDemoData = useCallback(() => {
    setTransactions((prev) => {
      const next = prev.filter((t) => !t.isDemo);
      void saveTransactions(next);
      return next;
    });
    handleUpdateSettings({ demoBannerDismissed: true });
    showToast('Sample demo entries cleared.');
  }, [handleUpdateSettings, showToast]);

  const handleLoadDemoData = useCallback(() => {
    const demo = createDemoTransactions();
    setTransactions((prev) => {
      const userOnly = prev.filter((t) => !t.isDemo);
      const next = [...demo, ...userOnly];
      void saveTransactions(next);
      return next;
    });
    handleUpdateSettings({ demoBannerDismissed: false });
    showToast('Sample entries loaded.');
  }, [handleUpdateSettings, showToast]);

  const handleClearAllData = useCallback(() => {
    setTransactions([]);
    setCategories(DEFAULT_CATEGORIES);
    void saveTransactions([]);
    void saveCategories(DEFAULT_CATEGORIES);
    handleUpdateSettings({ demoBannerDismissed: true });
    showToast('All local entries cleared.');
  }, [handleUpdateSettings, showToast]);

  const handleRestoreBackup = useCallback(
    (data: { transactions: Transaction[]; categories: Category[]; settings: AppSettings }) => {
      setTransactions(data.transactions);
      setCategories(data.categories);
      setSettings(data.settings);
      void saveTransactions(data.transactions);
      void saveCategories(data.categories);
      void saveSettings(data.settings);
    },
    []
  );

  const openQuickAdd = () => {
    setEditingTx(null);
    setSheetOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setSheetOpen(true);
  };

  const headerMeta = PAGE_TITLES[activeTab];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenQuickAdd={openQuickAdd}
        />

        {/* Main Content Canvas */}
        <div className="lg:pl-64 flex flex-col min-h-dvh">
          {/* Compact Sticky Top Bar */}
          <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-subtle)]/70 pt-safe">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-[56px]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex lg:hidden h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0">
                  <svg viewBox="0 0 32 32" className="w-4 h-4" aria-hidden="true">
                    <path
                      d="M8 10C8 7.79 9.79 6 12 6H22C23.1 6 24 6.9 24 8C24 9.1 23.1 10 22 10H13C12.45 10 12 10.45 12 11V21C12 21.55 12.45 22 13 22H22C23.1 22 24 22.9 24 24C24 25.1 23.1 26 22 26H12C9.79 26 8 24.21 8 22V10Z"
                      fill="var(--accent-primary)"
                    />
                    <circle cx="20.5" cy="16" r="3" fill="var(--accent-brass)" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h1 className="text-[17px] font-bold tracking-tight text-[var(--text-primary)] truncate leading-tight">
                    {headerMeta.title}
                  </h1>
                  <p className="hidden sm:block text-[11px] text-[var(--text-secondary)] truncate">
                    {headerMeta.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleUpdateSettings({
                    theme: settings.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors shrink-0"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px]" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>
          </header>

          {/* Active Screen */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-12">
            {!ready ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-44 rounded-[24px] bg-[var(--bg-surface)]" />
                <div className="h-64 rounded-[24px] bg-[var(--bg-surface)]" />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'home' && (
                    <HomeView
                      transactions={transactions}
                      categories={categories}
                      currency={settings.currency}
                      monthlyBudget={settings.monthlyBudget}
                      hasDemoData={hasDemoData}
                      showDemoBanner={!settings.demoBannerDismissed}
                      onClearDemoData={handleClearDemoData}
                      onDismissDemoBanner={() =>
                        handleUpdateSettings({ demoBannerDismissed: true })
                      }
                      onEditTransaction={openEditTx}
                      onDeleteTransaction={handleDeleteTransaction}
                      onOpenQuickAdd={openQuickAdd}
                      onViewAllHistory={() => setActiveTab('history')}
                      onViewAnalytics={() => setActiveTab('analytics')}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <AnalyticsView
                      transactions={transactions}
                      categories={categories}
                      currency={settings.currency}
                      onUpdateCategoryBudget={handleUpdateCategoryBudget}
                      onEditTransaction={openEditTx}
                      onDeleteTransaction={handleDeleteTransaction}
                    />
                  )}

                  {activeTab === 'history' && (
                    <HistoryView
                      transactions={transactions}
                      categories={categories}
                      currency={settings.currency}
                      onEditTransaction={openEditTx}
                      onDeleteTransaction={handleDeleteTransaction}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <SettingsView
                      settings={settings}
                      transactions={transactions}
                      categories={categories}
                      storageEngine={storageEngine}
                      onUpdateSettings={handleUpdateSettings}
                      onCreateCategory={handleCreateCategory}
                      onDeleteCategory={handleDeleteCategory}
                      onRestoreBackup={handleRestoreBackup}
                      onLoadDemoData={handleLoadDemoData}
                      onClearDemoData={handleClearDemoData}
                      onClearAllData={handleClearAllData}
                      onNotify={(msg, tone) => showToast(msg, tone)}
                      hasDemoData={hasDemoData}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>

        {/* Smart Inline Calculator Quick-Add / Edit Sheet */}
        <QuickAddSheet
          open={sheetOpen}
          onClose={() => {
            setSheetOpen(false);
            setEditingTx(null);
          }}
          onSave={handleSaveTransaction}
          onDelete={handleDeleteTransaction}
          onCreateCategory={handleCreateCategory}
          categories={categories}
          currency={settings.currency}
          editingTransaction={editingTx}
        />

        {/* Animated Undo Snackbar / Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              role="status"
              aria-live="polite"
              className={`fixed left-1/2 -translate-x-1/2 bottom-[84px] lg:bottom-6 z-50 flex items-center gap-3 rounded-2xl px-4 py-3 text-[13px] font-medium shadow-2xl border max-w-[92vw] ${
                toast.tone === 'error'
                  ? 'bg-[var(--accent-expense)] border-[var(--accent-expense)] text-white'
                  : 'bg-[var(--bg-surface-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
              }`}
            >
              <span className="truncate">{toast.message}</span>
              {toast.undoTx && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[12px] font-bold text-[var(--accent-primary-ink)] whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
