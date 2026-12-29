import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, CheckCircle2, Info, Plus, ShieldCheck, X } from 'lucide-react';
import type { Category, CurrencyCode, Transaction } from '../types';
import {
  buildCategoryBreakdown,
  calculateMonthlySummary,
  formatCurrency,
  groupTransactionsByDate,
} from '../utils/analytics';
import { CategoryIcon } from './CategoryIcon';
import { RollingNumber } from './RollingNumber';
import { TransactionRow } from './TransactionRow';

interface HomeViewProps {
  transactions: Transaction[];
  categories: Category[];
  currency: CurrencyCode;
  monthlyBudget: number;
  hasDemoData: boolean;
  showDemoBanner: boolean;
  onClearDemoData: () => void;
  onDismissDemoBanner: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onOpenQuickAdd: () => void;
  onViewAllHistory: () => void;
  onViewAnalytics: () => void;
}

export function HomeView({
  transactions,
  categories,
  currency,
  monthlyBudget,
  hasDemoData,
  showDemoBanner,
  onClearDemoData,
  onDismissDemoBanner,
  onEditTransaction,
  onDeleteTransaction,
  onOpenQuickAdd,
  onViewAllHistory,
  onViewAnalytics,
}: HomeViewProps) {
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const summary = useMemo(
    () => calculateMonthlySummary(transactions, monthlyBudget),
    [transactions, monthlyBudget]
  );

  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 12),
    [transactions]
  );

  const groupedRecent = useMemo(
    () => groupTransactionsByDate(recentTransactions),
    [recentTransactions]
  );

  const topCategories = useMemo(() => {
    const now = new Date();
    const thisMonthTx = transactions.filter((t) => {
      const d = new Date(t.timestamp);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    return buildCategoryBreakdown(thisMonthTx, categories, thisMonthTx).slice(0, 4);
  }, [transactions, categories]);

  const barColor =
    summary.budgetStatus.tone === 'critical'
      ? 'var(--accent-expense)'
      : summary.budgetStatus.tone === 'warning'
        ? 'var(--accent-brass)'
        : 'var(--accent-primary)';

  const statusTextColor =
    summary.budgetStatus.tone === 'critical'
      ? 'text-[var(--accent-expense)]'
      : summary.budgetStatus.tone === 'warning'
        ? 'text-[var(--accent-brass)]'
        : 'text-[var(--accent-income)]';

  const StatusIcon =
    summary.budgetStatus.tone === 'critical'
      ? AlertTriangle
      : summary.budgetStatus.tone === 'warning'
        ? Info
        : CheckCircle2;

  return (
    <div className="space-y-6">
      {/* First-launch sample demo banner */}
      <AnimatePresence>
        {hasDemoData && showDemoBanner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[var(--accent-brass-soft)] border border-[var(--accent-brass)]/35 px-4 py-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Info className="w-4 h-4 text-[var(--accent-brass)] shrink-0" />
              <p className="text-[13px] font-medium text-[var(--text-primary)]">
                Showing sample entries to preview charts.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClearDemoData}
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-1.5 text-[12px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors whitespace-nowrap min-h-[34px]"
              >
                Clear Demo Data
              </button>
              <button
                type="button"
                onClick={onDismissDemoBanner}
                aria-label="Dismiss demo banner"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Grid: Single column mobile, balanced 12-col desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Primary column: Hero Card + Top Categories */}
        <div className="lg:col-span-5 space-y-5">
          <section
            aria-label="Monthly budget overview"
            className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Spent in {summary.monthLabel}
                </p>
                <h2 className="mt-1 text-[34px] sm:text-[38px] font-bold tracking-tight leading-none text-[var(--text-primary)]">
                  <RollingNumber value={summary.monthSpent} currency={currency} />
                </h2>
              </div>

              <span className={`inline-flex items-center gap-1 text-[12px] font-semibold whitespace-nowrap ${statusTextColor}`}>
                <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                {summary.budgetStatus.label}
              </span>
            </div>

            {/* Dynamic progress bar shifting tone at 70% (Brass) and 90% (Crimson) */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-[12px] mb-2">
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {summary.budgetStatus.rawPercent}% of {formatCurrency(monthlyBudget, currency)} budget
                </span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {summary.remainingBudget >= 0
                    ? `${formatCurrency(summary.remainingBudget, currency)} left`
                    : `${formatCurrency(Math.abs(summary.remainingBudget), currency)} over`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: summary.budgetStatus.percent / 100 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 28 }}
                  style={{ transformOrigin: 'left', backgroundColor: barColor }}
                  className="h-full w-full rounded-full"
                />
              </div>
            </div>

            {/* Safe-to-Spend Today & Secondary Metrics */}
            <div className="mt-5 grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <div>
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-secondary)]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-brass)]" aria-hidden="true" />
                  Safe to spend today
                </p>
                <p className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                  <RollingNumber value={summary.safeToSpendToday} currency={currency} />
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {summary.daysLeftInMonth} {summary.daysLeftInMonth === 1 ? 'day' : 'days'} left in month
                </p>
              </div>

              <div className="border-l border-[var(--border-subtle)] pl-3">
                <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Income this month
                </p>
                <p className="mt-1 text-[20px] font-bold text-[var(--accent-income)] tabular-nums">
                  <RollingNumber value={summary.monthIncome} currency={currency} />
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Net {formatCurrency(summary.netCashflow, currency, { signed: true })}
                </p>
              </div>
            </div>
          </section>

          {/* Compact Top Categories summary */}
          <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Top categories
              </h3>
              <button
                type="button"
                onClick={onViewAnalytics}
                className="flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
              >
                <span>Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {topCategories.length === 0 ? (
              <p className="py-4 text-[13px] text-[var(--text-secondary)]">
                Log an expense to see your category pace.
              </p>
            ) : (
              <div className="space-y-3.5">
                {topCategories.map((item) => {
                  const fillColor =
                    item.budgetStatus.tone === 'critical'
                      ? 'var(--accent-expense)'
                      : item.budgetStatus.tone === 'warning'
                        ? 'var(--accent-brass)'
                        : item.category.color;
                  return (
                    <div key={item.category.id}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="flex items-center gap-2 min-w-0">
                          <span style={{ color: item.category.color }}>
                            <CategoryIcon name={item.category.icon} className="w-4 h-4" />
                          </span>
                          <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                            {item.category.name}
                          </span>
                        </span>
                        <span className="text-[13px] font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                          {formatCurrency(item.total, currency)}
                          <span className="text-[11px] font-normal text-[var(--text-muted)] ml-1.5">
                            {Math.round(item.sharePercent)}%
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: Math.max(0.03, item.sharePercent / 100) }}
                          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                          style={{ transformOrigin: 'left', backgroundColor: fillColor }}
                          className="h-full w-full rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right / Secondary column: Recent Transactions Feed */}
        <section className="lg:col-span-7 rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Recent activity
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
                Swipe left to delete · Tap to edit
              </p>
            </div>
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={onViewAllHistory}
                className="flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap min-h-[36px]"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {groupedRecent.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] mb-3">
                <Plus className="w-5 h-5" />
              </div>
              <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                No entries yet
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)] max-w-[260px]">
                Use the smart calculator to log your first expense or income locally.
              </p>
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="mt-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] px-4 py-2.5 text-[13px] font-semibold min-h-[44px]"
              >
                Add first entry
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedRecent.map((group) => (
                <div key={group.key}>
                  <div className="flex items-center justify-between px-1 mb-2">
                    <h4 className="text-[12px] font-semibold text-[var(--text-secondary)]">
                      {group.title}
                    </h4>
                    <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                      {group.totalExpense > 0 && `−${formatCurrency(group.totalExpense, currency)}`}
                      {group.totalExpense > 0 && group.totalIncome > 0 && ' · '}
                      {group.totalIncome > 0 && `+${formatCurrency(group.totalIncome, currency)}`}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <AnimatePresence initial={false}>
                      {group.items.map((tx, idx) => (
                        <TransactionRow
                          key={tx.id}
                          transaction={tx}
                          category={categoryMap.get(tx.categoryId)}
                          currency={currency}
                          onEdit={onEditTransaction}
                          onDelete={onDeleteTransaction}
                          index={idx}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
