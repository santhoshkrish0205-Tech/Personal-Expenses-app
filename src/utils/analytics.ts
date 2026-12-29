import { CURRENCIES } from '../constants/defaults';
import type {
  BudgetStatus,
  Category,
  CategoryBreakdownItem,
  CurrencyCode,
  CustomDateRange,
  DailyTrendPoint,
  PaymentMode,
  TimeframeKey,
  Transaction,
  TransactionType,
} from '../types';

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options?: { maximumFractionDigits?: number; compact?: boolean; signed?: boolean }
): string {
  const cfg = CURRENCIES[currency];
  const maxDigits = options?.maximumFractionDigits ?? (Math.abs(amount) % 1 === 0 ? 0 : 2);
  const abs = Math.abs(amount);

  let formatted: string;
  if (options?.compact && abs >= 1000) {
    formatted = new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(abs);
  } else {
    formatted = new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: maxDigits,
    }).format(abs);
  }

  if (options?.signed && amount !== 0) {
    return amount > 0 ? `+${formatted}` : `−${formatted}`;
  }
  return amount < 0 ? `−${formatted}` : formatted;
}

export function getDateKey(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

export function getDaysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export function getBudgetStatus(spent: number, budget: number): BudgetStatus {
  if (budget <= 0) {
    return {
      ratio: 0,
      percent: 0,
      rawPercent: 0,
      tone: 'healthy',
      label: 'No limit set',
    };
  }

  const ratio = spent / budget;
  const rawPercent = Math.round(ratio * 100);
  const percent = Math.min(100, Math.max(0, ratio * 100));

  if (ratio >= 0.9) {
    return {
      ratio,
      percent,
      rawPercent,
      tone: 'critical',
      label: ratio > 1 ? 'Over budget' : 'Near limit',
    };
  }
  if (ratio >= 0.7) {
    return {
      ratio,
      percent,
      rawPercent,
      tone: 'warning',
      label: 'Approaching limit',
    };
  }
  return {
    ratio,
    percent,
    rawPercent,
    tone: 'healthy',
    label: 'On track',
  };
}

export interface MonthlySummary {
  monthSpent: number;
  monthIncome: number;
  remainingBudget: number;
  netCashflow: number;
  daysLeftInMonth: number; // inclusive of today, min 1
  safeToSpendToday: number;
  budgetStatus: BudgetStatus;
  monthLabel: string;
}

export function calculateMonthlySummary(
  transactions: Transaction[],
  monthlyBudget: number,
  referenceDate: Date = new Date()
): MonthlySummary {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  let monthSpent = 0;
  let monthIncome = 0;

  for (const tx of transactions) {
    const d = new Date(tx.timestamp);
    if (d.getFullYear() === year && d.getMonth() === month) {
      if (tx.type === 'expense') monthSpent += tx.amount;
      else monthIncome += tx.amount;
    }
  }

  monthSpent = Math.round(monthSpent * 100) / 100;
  monthIncome = Math.round(monthIncome * 100) / 100;

  const remainingBudget = Math.round((monthlyBudget - monthSpent) * 100) / 100;
  const totalDays = getDaysInMonth(referenceDate);
  const daysLeftInMonth = Math.max(1, totalDays - referenceDate.getDate() + 1);
  const safeToSpendToday =
    remainingBudget > 0 ? Math.round((remainingBudget / daysLeftInMonth) * 100) / 100 : 0;

  const monthLabel = referenceDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return {
    monthSpent,
    monthIncome,
    remainingBudget,
    netCashflow: Math.round((monthIncome - monthSpent) * 100) / 100,
    daysLeftInMonth,
    safeToSpendToday,
    budgetStatus: getBudgetStatus(monthSpent, monthlyBudget),
    monthLabel,
  };
}

export function getTimeframeBounds(
  timeframe: TimeframeKey,
  customRange?: CustomDateRange,
  referenceDate: Date = new Date()
): { start: Date; end: Date } {
  const startOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const endOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  );

  if (timeframe === 'today') {
    return { start: startOfToday, end: endOfToday };
  }

  if (timeframe === 'week') {
    // Rolling 7-day window ending today (clear & intuitive for personal spending)
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);
    return { start, end: endOfToday };
  }

  if (timeframe === 'month') {
    const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() + 1,
      0,
      23,
      59,
      59,
      999
    );
    return { start, end };
  }

  // Custom range
  const sParts = customRange?.start ? customRange.start.split('-').map(Number) : null;
  const eParts = customRange?.end ? customRange.end.split('-').map(Number) : null;
  const start =
    sParts && sParts.length === 3 && !sParts.some(Number.isNaN)
      ? new Date(sParts[0], sParts[1] - 1, sParts[2], 0, 0, 0, 0)
      : new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0, 0);
  const end =
    eParts && eParts.length === 3 && !eParts.some(Number.isNaN)
      ? new Date(eParts[0], eParts[1] - 1, eParts[2], 23, 59, 59, 999)
      : endOfToday;

  if (start > end) {
    return {
      start: new Date(end.getFullYear(), end.getMonth(), end.getDate(), 0, 0, 0, 0),
      end: new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999),
    };
  }
  return { start, end };
}

export interface TransactionFilterOptions {
  timeframe?: TimeframeKey;
  customRange?: CustomDateRange;
  search?: string;
  categoryId?: string | null;
  paymentMode?: PaymentMode | 'all';
  type?: TransactionType | 'all';
  referenceDate?: Date;
}

export function filterTransactions(
  transactions: Transaction[],
  categories: Category[],
  options: TransactionFilterOptions
): Transaction[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const query = options.search?.trim().toLowerCase() ?? '';
  const bounds = options.timeframe
    ? getTimeframeBounds(options.timeframe, options.customRange, options.referenceDate)
    : null;

  return transactions
    .filter((tx) => {
      if (bounds) {
        const ts = new Date(tx.timestamp).getTime();
        if (ts < bounds.start.getTime() || ts > bounds.end.getTime()) return false;
      }
      if (options.type && options.type !== 'all' && tx.type !== options.type) return false;
      if (options.categoryId && tx.categoryId !== options.categoryId) return false;
      if (options.paymentMode && options.paymentMode !== 'all' && tx.paymentMode !== options.paymentMode) {
        return false;
      }
      if (query) {
        const catName = categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
        const haystack = `${tx.note} ${catName} ${tx.paymentMode} ${tx.amount}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export interface TransactionGroup {
  key: 'today' | 'yesterday' | 'earlier';
  title: string;
  totalExpense: number;
  totalIncome: number;
  items: Transaction[];
}

export function groupTransactionsByDate(
  transactions: Transaction[],
  referenceDate: Date = new Date()
): TransactionGroup[] {
  const todayKey = getDateKey(referenceDate);
  const yesterday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 1
  );
  const yesterdayKey = getDateKey(yesterday);

  const buckets: Record<'today' | 'yesterday' | 'earlier', Transaction[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  };

  const sorted = [...transactions].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  for (const tx of sorted) {
    const k = getDateKey(tx.timestamp);
    if (k === todayKey) buckets.today.push(tx);
    else if (k === yesterdayKey) buckets.yesterday.push(tx);
    else buckets.earlier.push(tx);
  }

  const order: Array<{ key: 'today' | 'yesterday' | 'earlier'; title: string }> = [
    { key: 'today', title: 'Today' },
    { key: 'yesterday', title: 'Yesterday' },
    { key: 'earlier', title: 'Earlier' },
  ];

  return order
    .filter((g) => buckets[g.key].length > 0)
    .map((g) => {
      let totalExpense = 0;
      let totalIncome = 0;
      for (const tx of buckets[g.key]) {
        if (tx.type === 'expense') totalExpense += tx.amount;
        else totalIncome += tx.amount;
      }
      return {
        key: g.key,
        title: g.title,
        totalExpense: Math.round(totalExpense * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        items: buckets[g.key],
      };
    });
}

export function buildCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  allMonthTransactions?: Transaction[]
): CategoryBreakdownItem[] {
  const totals = new Map<string, { total: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    grandTotal += tx.amount;
    const prev = totals.get(tx.categoryId) ?? { total: 0, count: 0 };
    totals.set(tx.categoryId, { total: prev.total + tx.amount, count: prev.count + 1 });
  }

  // Monthly budget utilization uses current month's spend when provided
  const monthTotals = new Map<string, number>();
  const source = allMonthTransactions ?? transactions;
  for (const tx of source) {
    if (tx.type !== 'expense') continue;
    monthTotals.set(tx.categoryId, (monthTotals.get(tx.categoryId) ?? 0) + tx.amount);
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, agg] of totals.entries()) {
    const category = categories.find((c) => c.id === categoryId) ?? {
      id: categoryId,
      name: 'Other',
      icon: 'tag' as const,
      color: '#8C7A6B',
      type: 'expense' as const,
      monthlyBudget: 0,
    };
    const roundedTotal = Math.round(agg.total * 100) / 100;
    const monthSpent = monthTotals.get(categoryId) ?? roundedTotal;
    items.push({
      category,
      total: roundedTotal,
      count: agg.count,
      sharePercent: grandTotal > 0 ? Math.round((agg.total / grandTotal) * 1000) / 10 : 0,
      budget: category.monthlyBudget,
      budgetStatus: getBudgetStatus(monthSpent, category.monthlyBudget),
    });
  }

  return items.sort((a, b) => b.total - a.total);
}

export function buildDailyTrend(
  transactions: Transaction[],
  timeframe: TimeframeKey,
  customRange?: CustomDateRange,
  referenceDate: Date = new Date()
): DailyTrendPoint[] {
  const { start, end } = getTimeframeBounds(timeframe, customRange, referenceDate);
  const byDay = new Map<string, { expense: number; income: number; count: number }>();

  for (const tx of transactions) {
    const d = new Date(tx.timestamp);
    if (d < start || d > end) continue;
    const key = getDateKey(d);
    const prev = byDay.get(key) ?? { expense: 0, income: 0, count: 0 };
    if (tx.type === 'expense') prev.expense += tx.amount;
    else prev.income += tx.amount;
    prev.count += 1;
    byDay.set(key, prev);
  }

  const points: DailyTrendPoint[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const finalDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  // Cap rendered bar series at 31 days max by sampling/bucketing if user selects a huge range
  const totalSpanDays = Math.floor((finalDay.getTime() - cursor.getTime()) / 86400000) + 1;
  const maxEnd =
    timeframe === 'month' && finalDay > referenceDate
      ? new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
      : finalDay;

  if (totalSpanDays > 45) {
    const entries = Array.from(byDay.entries()).sort(([a], [b]) => a.localeCompare(b));
    return entries.map(([key, agg]) => {
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return {
        dateKey: key,
        label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        shortLabel: dt.toLocaleDateString('en-US', { day: 'numeric' }),
        expense: Math.round(agg.expense * 100) / 100,
        income: Math.round(agg.income * 100) / 100,
        count: agg.count,
      };
    });
  }

  while (cursor <= maxEnd) {
    const key = getDateKey(cursor);
    const agg = byDay.get(key) ?? { expense: 0, income: 0, count: 0 };
    points.push({
      dateKey: key,
      label: cursor.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      shortLabel:
        timeframe === 'week'
          ? cursor.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2)
          : String(cursor.getDate()),
      expense: Math.round(agg.expense * 100) / 100,
      income: Math.round(agg.income * 100) / 100,
      count: agg.count,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return points;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[]
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['Date', 'Type', 'Amount', 'Category', 'Payment Mode', 'Note', 'Expression'].join(',');
  const rows = [...transactions]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .map((tx) =>
      [
        escapeCsvCell(tx.timestamp),
        escapeCsvCell(tx.type),
        escapeCsvCell(tx.amount),
        escapeCsvCell(catMap.get(tx.categoryId) ?? tx.categoryId),
        escapeCsvCell(tx.paymentMode),
        escapeCsvCell(tx.note),
        escapeCsvCell(tx.expression ?? ''),
      ].join(',')
    );
  return [header, ...rows].join('\n');
}
