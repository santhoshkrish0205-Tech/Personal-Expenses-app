import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Pencil, X } from 'lucide-react';
import type {
  Category,
  CurrencyCode,
  CustomDateRange,
  TimeframeKey,
  Transaction,
} from '../types';
import {
  buildCategoryBreakdown,
  buildDailyTrend,
  filterTransactions,
  formatCurrency,
  getBudgetStatus,
  getDateKey,
} from '../utils/analytics';
import { CategoryDonutChart } from './CategoryDonutChart';
import { CategoryIcon } from './CategoryIcon';
import { DailyTrendChart } from './DailyTrendChart';
import { RollingNumber } from './RollingNumber';
import { TransactionRow } from './TransactionRow';

interface AnalyticsViewProps {
  transactions: Transaction[];
  categories: Category[];
  currency: CurrencyCode;
  onUpdateCategoryBudget: (categoryId: string, limit: number) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
}

const TIMEFRAMES: Array<{ key: TimeframeKey; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'custom', label: 'Custom' },
];

export function AnalyticsView({
  transactions,
  categories,
  currency,
  onUpdateCategoryBudget,
  onEditTransaction,
  onDeleteTransaction,
}: AnalyticsViewProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>('month');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState('');

  const today = new Date();
  const [customRange, setCustomRange] = useState<CustomDateRange>({
    start: getDateKey(new Date(today.getFullYear(), today.getMonth(), 1)),
    end: getDateKey(today),
  });

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const periodTransactions = useMemo(
    () =>
      filterTransactions(transactions, categories, {
        timeframe,
        customRange,
      }),
    [transactions, categories, timeframe, customRange]
  );

  const monthTransactions = useMemo(
    () => filterTransactions(transactions, categories, { timeframe: 'month' }),
    [transactions, categories]
  );

  const metrics = useMemo(() => {
    let spent = 0;
    let income = 0;
    for (const tx of periodTransactions) {
      if (tx.type === 'expense') spent += tx.amount;
      else income += tx.amount;
    }
    return {
      spent: Math.round(spent * 100) / 100,
      income: Math.round(income * 100) / 100,
      net: Math.round((income - spent) * 100) / 100,
      count: periodTransactions.length,
    };
  }, [periodTransactions]);

  const breakdown = useMemo(
    () => buildCategoryBreakdown(periodTransactions, categories, monthTransactions),
    [periodTransactions, categories, monthTransactions]
  );

  const trendPoints = useMemo(
    () => buildDailyTrend(transactions, timeframe, customRange),
    [transactions, timeframe, customRange]
  );

  const avgDailySpend = useMemo(() => {
    const activeDays = Math.max(1, trendPoints.length);
    return Math.round((metrics.spent / activeDays) * 100) / 100;
  }, [metrics.spent, trendPoints.length]);

  const filteredBySlice = useMemo(() => {
    if (!selectedCategoryId) return [];
    return periodTransactions.filter(
      (tx) => tx.categoryId === selectedCategoryId && tx.type === 'expense'
    );
  }, [periodTransactions, selectedCategoryId]);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense' || c.type === 'both'),
    [categories]
  );

  const monthSpendByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return map;
  }, [monthTransactions]);

  const handleSaveBudget = (catId: string) => {
    const num = Number(budgetDraft);
    if (Number.isFinite(num) && num >= 0) {
      onUpdateCategoryBudget(catId, Math.round(num));
    }
    setEditingBudgetId(null);
  };

  return (
    <div className="space-y-6">
      {/* Interactive Timeframe Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          className="inline-flex w-full sm:w-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1"
          role="tablist"
          aria-label="Analytics timeframe"
        >
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf.key;
            return (
              <button
                key={tf.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTimeframe(tf.key);
                  setSelectedCategoryId(null);
                }}
                className={`relative z-10 flex-1 sm:flex-none rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                  active ? 'text-[var(--accent-primary-ink)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="analytics-timeframe-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-[var(--accent-primary)] -z-10"
                  />
                )}
                {tf.label}
              </button>
            );
          })}
        </div>

        {/* Custom range pickers */}
        <AnimatePresence>
          {timeframe === 'custom' && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex items-center gap-2"
            >
              <input
                type="date"
                value={customRange.start}
                onChange={(e) => setCustomRange((r) => ({ ...r, start: e.target.value }))}
                aria-label="Start date"
                className="flex-1 sm:flex-none rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] text-[var(--text-primary)] tabular-nums min-h-[40px]"
              />
              <span className="text-[12px] text-[var(--text-muted)]">to</span>
              <input
                type="date"
                value={customRange.end}
                onChange={(e) => setCustomRange((r) => ({ ...r, end: e.target.value }))}
                aria-label="End date"
                className="flex-1 sm:flex-none rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] text-[var(--text-primary)] tabular-nums min-h-[40px]"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total spent', value: metrics.spent, color: 'text-[var(--text-primary)]' },
          { label: 'Total income', value: metrics.income, color: 'text-[var(--accent-income)]' },
          {
            label: 'Net flow',
            value: metrics.net,
            signed: true,
            color: metrics.net >= 0 ? 'text-[var(--accent-income)]' : 'text-[var(--accent-expense)]',
          },
          { label: 'Avg per day', value: avgDailySpend, color: 'text-[var(--text-primary)]' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-[20px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4"
          >
            <p className="text-[12px] font-medium text-[var(--text-secondary)]">{stat.label}</p>
            <p className={`mt-1 text-[20px] font-bold tabular-nums ${stat.color}`}>
              <RollingNumber
                value={stat.value}
                currency={currency}
                signed={stat.signed}
                compact={Math.abs(stat.value) >= 1000000}
              />
            </p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Category breakdown
            </h3>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <X className="w-3.5 h-3.5" />
                Clear filter
              </button>
            )}
          </div>
          <CategoryDonutChart
            items={breakdown}
            totalSpent={metrics.spent}
            currency={currency}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
          />
        </section>

        <section className="lg:col-span-7 flex flex-col justify-between rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="mb-4">
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Daily spending trend
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              Tap or hover a bar to inspect that day
            </p>
          </div>
          <DailyTrendChart points={trendPoints} currency={currency} />
        </section>
      </div>

      {/* Filtered transactions when a donut slice is tapped */}
      <AnimatePresence>
        {selectedCategoryId && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                {categoryMap.get(selectedCategoryId)?.name ?? 'Category'} entries (
                {filteredBySlice.length})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Show all
              </button>
            </div>
            <div className="space-y-1.5">
              {filteredBySlice.map((tx, idx) => (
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
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Monthly Category Budgets */}
      <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
        <div className="mb-4">
          <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
            Monthly category budgets
          </h3>
          <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
            Tap the pencil icon to adjust any limit
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          {expenseCategories.map((cat) => {
            const spent = monthSpendByCat.get(cat.id) ?? 0;
            const status = getBudgetStatus(spent, cat.monthlyBudget);
            const barColor =
              status.tone === 'critical'
                ? 'var(--accent-expense)'
                : status.tone === 'warning'
                  ? 'var(--accent-brass)'
                  : cat.color;

            const isEditing = editingBudgetId === cat.id;

            return (
              <div key={cat.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {cat.name}
                    </span>
                  </span>

                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={budgetDraft}
                        onChange={(e) => setBudgetDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveBudget(cat.id);
                          if (e.key === 'Escape') setEditingBudgetId(null);
                        }}
                        aria-label={`Budget limit for ${cat.name}`}
                        autoFocus
                        className="w-24 rounded-lg bg-[var(--bg-canvas)] border border-[var(--accent-primary)] px-2 py-1 text-[12px] text-[var(--text-primary)] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveBudget(cat.id)}
                        aria-label={`Save ${cat.name} budget`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                        <strong className="text-[var(--text-primary)]">
                          {formatCurrency(spent, currency)}
                        </strong>{' '}
                        / {cat.monthlyBudget > 0 ? formatCurrency(cat.monthlyBudget, currency) : 'No limit'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBudgetId(cat.id);
                          setBudgetDraft(String(cat.monthlyBudget || ''));
                        }}
                        aria-label={`Edit ${cat.name} budget`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: cat.monthlyBudget > 0 ? status.percent / 100 : 0 }}
                    transition={{ type: 'spring', stiffness: 240, damping: 28 }}
                    style={{ transformOrigin: 'left', backgroundColor: barColor }}
                    className="h-full w-full rounded-full"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-muted)]">
                    {cat.monthlyBudget > 0 ? status.label : 'Tap pencil to set limit'}
                  </span>
                  {cat.monthlyBudget > 0 && (
                    <span
                      className={`font-semibold tabular-nums ${
                        status.tone === 'critical'
                          ? 'text-[var(--accent-expense)]'
                          : status.tone === 'warning'
                            ? 'text-[var(--accent-brass)]'
                            : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {status.rawPercent}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
