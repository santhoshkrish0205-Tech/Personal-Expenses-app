import { motion } from 'framer-motion';
import { BarChart3, Clock, Home, Plus, Settings } from 'lucide-react';
import type { TabKey } from '../types';

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenQuickAdd: () => void;
}

const LEFT_TABS: Array<{ key: TabKey; label: string; icon: typeof Home }> = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const RIGHT_TABS: Array<{ key: TabKey; label: string; icon: typeof Home }> = [
  { key: 'history', label: 'History', icon: Clock },
  { key: 'settings', label: 'Settings', icon: Settings },
];

const ALL_TABS = [...LEFT_TABS, ...RIGHT_TABS];

export function BottomNav({ activeTab, onSelectTab, onOpenQuickAdd }: BottomNavProps) {
  return (
    <>
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] px-4 py-6 z-30">
        <div className="flex items-center gap-2.5 px-2.5 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] shrink-0">
            <svg viewBox="0 0 32 32" className="w-5 h-5" aria-hidden="true">
              <path
                d="M8 10C8 7.79 9.79 6 12 6H22C23.1 6 24 6.9 24 8C24 9.1 23.1 10 22 10H13C12.45 10 12 10.45 12 11V21C12 21.55 12.45 22 13 22H22C23.1 22 24 22.9 24 24C24 25.1 23.1 26 22 26H12C9.79 26 8 24.21 8 22V10Z"
                fill="var(--accent-primary)"
              />
              <circle cx="20.5" cy="16" r="3" fill="var(--accent-brass)" />
            </svg>
          </div>
          <span className="text-[17px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Copper Ledger
          </span>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onOpenQuickAdd}
          className="mb-6 flex items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-ink)] px-4 py-3 text-[14px] font-semibold transition-colors min-h-[48px]"
          style={{ boxShadow: 'var(--shadow-fab)' }}
        >
          <Plus className="w-5 h-5" strokeWidth={2.5} />
          <span className="whitespace-nowrap">Add Entry</span>
        </motion.button>

        <nav className="flex flex-col gap-1" aria-label="Main navigation">
          {ALL_TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectTab(key)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[14px] font-semibold transition-colors text-left min-h-[44px] ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30"
                  />
                )}
                <Icon
                  className={`relative z-10 w-[19px] h-[19px] ${
                    active ? 'text-[var(--accent-primary)]' : ''
                  }`}
                  strokeWidth={active ? 2.2 : 1.8}
                />
                <span className="relative z-10 whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto px-3 pt-4 border-t border-[var(--border-subtle)]">
          <p className="text-[12px] text-[var(--text-muted)]">
            Stored locally on your device.
          </p>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Navigation Bar with center FAB */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-nav)] backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center h-[64px] px-1">
          {LEFT_TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectTab(key)}
                aria-current={active ? 'page' : undefined}
                className="relative flex flex-col items-center justify-center gap-0.5 h-[52px] rounded-2xl min-w-[44px]"
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className="absolute inset-x-2 inset-y-1 rounded-2xl bg-[var(--accent-primary-soft)]"
                  />
                )}
                <Icon
                  className={`relative z-10 w-[21px] h-[21px] transition-colors ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                  strokeWidth={active ? 2.25 : 1.8}
                />
                <span
                  className={`relative z-10 text-[10px] font-semibold tracking-tight whitespace-nowrap ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}

          {/* Center Floating Quick-Add Action Button */}
          <div className="flex items-center justify-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onOpenQuickAdd}
              aria-label="Open expense calculator"
              className="-mt-7 flex h-[56px] w-[56px] items-center justify-center rounded-[20px] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-4 border-[var(--bg-canvas)] transition-colors"
              style={{ boxShadow: 'var(--shadow-fab)' }}
            >
              <Plus className="w-6 h-6" strokeWidth={2.6} />
            </motion.button>
          </div>

          {RIGHT_TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectTab(key)}
                aria-current={active ? 'page' : undefined}
                className="relative flex flex-col items-center justify-center gap-0.5 h-[52px] rounded-2xl min-w-[44px]"
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className="absolute inset-x-2 inset-y-1 rounded-2xl bg-[var(--accent-primary-soft)]"
                  />
                )}
                <Icon
                  className={`relative z-10 w-[21px] h-[21px] transition-colors ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                  strokeWidth={active ? 2.25 : 1.8}
                />
                <span
                  className={`relative z-10 text-[10px] font-semibold tracking-tight whitespace-nowrap ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
