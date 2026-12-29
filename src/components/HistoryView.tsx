import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PAYMENT_MODES } from '../constants/defaults';
import type {
  Category,
  CurrencyCode,
  PaymentMode,
  Transaction,
  TransactionType,
} from '../types';
import {
  filterTransactions,
  formatCurrency,
  groupTransactionsByDate,
} from '../utils/analytics';
import { TransactionRow } from './TransactionRow';

interface HistoryViewProps {
  transactions: Transaction[];
  categories: Category[];
  currency: CurrencyCode;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
}

export function HistoryView({
  transactions,
  categories,
  currency,
  onEditTransaction,
  onDeleteTransaction,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [paymentFilter, setPaymentFilter] = useState<PaymentMode | 'all'>('all');
  const [showFilters, setShowFilters] = useState(true);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(
    () =>
      filterTransactions(transactions, categories, {
        search,
        type: typeFilter,
        categoryId: categoryFilter,
        paymentMode: paymentFilter,
      }),
    [transactions, categories, search, typeFilter, categoryFilter, paymentFilter]
  );

  const grouped = useMemo(() => groupTransactionsByDate(filtered), [filtered]);

  const totals = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const tx of filtered) {
      if (tx.type === 'expense') expense += tx.amount;
      else income += tx.amount;
    }
    return {
      expense: Math.round(expense * 100) / 100,
      income: Math.round(income * 100) / 100,
    };
  }, [filtered]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    typeFilter !== 'all' ||
    categoryFilter !== null ||
    paymentFilter !== 'all';

  const clearAllFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter(null);
    setPaymentFilter('all');
  };

  return (
    <div className="space-y-4">
      {/* Search + Multi-Filter Controls */}
      <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, categories, payment modes..."
              aria-label="Search transactions"
              className="w-full rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] pl-10 pr-9 py-2.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] min-h-[44px]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-label="Toggle filter controls"
            className={`flex h-[44px] items-center gap-1.5 rounded-2xl border px-3.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showFilters
                ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/40 text-[var(--text-primary)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {/* Type filter */}
            <div className="flex rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-1">
              {(['all', 'expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  aria-pressed={typeFilter === t}
                  className={`flex-1 rounded-lg py-1.5 text-[12px] font-semibold capitalize transition-colors min-h-[34px] ${
                    typeFilter === t
                      ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Category filter */}
            <select
              value={categoryFilter ?? ''}
              onChange={(e) => setCategoryFilter(e.target.value || null)}
              aria-label="Filter by category"
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] min-h-[42px]"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            {/* Payment mode filter */}
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as PaymentMode | 'all')}
              aria-label="Filter by payment mode"
              className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] min-h-[42px]"
            >
              <option value="all">All payment modes</option>
              {PAYMENT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Filter summary line */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-[12px]">
          <p className="text-[var(--text-secondary)] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
            {totals.expense > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[var(--text-primary)] font-medium">
                  Spent {formatCurrency(totals.expense, currency)}
                </span>
              </>
            )}
            {totals.income > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[var(--accent-income)] font-medium">
                  Income {formatCurrency(totals.income, currency)}
                </span>
              </>
            )}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Filtered Results */}
      <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
        {grouped.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-[15px] font-semibold text-[var(--text-primary)]">
              No matching entries
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Try adjusting your search keyword or active filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] px-4 py-2 text-[13px] font-semibold text-[var(--text-primary)] min-h-[40px]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {grouped.map((group) => (
              <div key={group.key}>
                <div className="flex items-center justify-between px-1 mb-2">
                  <h3 className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    {group.title}
                  </h3>
                  <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                    {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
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
  );
}
