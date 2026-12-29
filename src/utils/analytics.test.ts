import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CATEGORIES } from '../constants/defaults';
import type { Transaction } from '../types';
import {
  buildCategoryBreakdown,
  buildDailyTrend,
  buildTransactionsCsv,
  calculateMonthlySummary,
  filterTransactions,
  getBudgetStatus,
  groupTransactionsByDate,
} from './analytics';

const REF_DATE = new Date(2026, 11, 20, 12, 0, 0); // Dec 20, 2026 (12 days left incl today)

const SAMPLE_TX: Transaction[] = [
  {
    id: '1',
    type: 'expense',
    amount: 500,
    categoryId: 'food',
    paymentMode: 'UPI',
    note: 'Lunch bowl',
    timestamp: new Date(2026, 11, 20, 13, 0).toISOString(),
  },
  {
    id: '2',
    type: 'expense',
    amount: 1500,
    categoryId: 'groceries',
    paymentMode: 'Card',
    note: 'Fresh market, greens',
    timestamp: new Date(2026, 11, 19, 17, 0).toISOString(),
  },
  {
    id: '3',
    type: 'expense',
    amount: 4000,
    categoryId: 'bills',
    paymentMode: 'Bank',
    note: 'Electricity bill',
    timestamp: new Date(2026, 11, 10, 10, 0).toISOString(),
  },
  {
    id: '4',
    type: 'income',
    amount: 20000,
    categoryId: 'salary',
    paymentMode: 'Bank',
    note: 'Bonus',
    timestamp: new Date(2026, 11, 5, 9, 0).toISOString(),
  },
];

test('getBudgetStatus shifts tone cleanly at 70% and 90%', () => {
  assert.equal(getBudgetStatus(500, 1000).tone, 'healthy');
  assert.equal(getBudgetStatus(700, 1000).tone, 'warning');
  assert.equal(getBudgetStatus(900, 1000).tone, 'critical');
  assert.equal(getBudgetStatus(1200, 1000).label, 'Over budget');
});

test('calculateMonthlySummary computes remaining budget and safe-to-spend today', () => {
  const summary = calculateMonthlySummary(SAMPLE_TX, 18000, REF_DATE);
  assert.equal(summary.monthSpent, 6000);
  assert.equal(summary.monthIncome, 20000);
  assert.equal(summary.remainingBudget, 12000);
  assert.equal(summary.daysLeftInMonth, 12);
  assert.equal(summary.safeToSpendToday, 1000);

  const over = calculateMonthlySummary(SAMPLE_TX, 5000, REF_DATE);
  assert.equal(over.remainingBudget, -1000);
  assert.equal(over.safeToSpendToday, 0);
});

test('filterTransactions filters by timeframe, keyword, payment mode, and category', () => {
  const todayOnly = filterTransactions(SAMPLE_TX, DEFAULT_CATEGORIES, {
    timeframe: 'today',
    referenceDate: REF_DATE,
  });
  assert.equal(todayOnly.length, 1);
  assert.equal(todayOnly[0].id, '1');

  const weekOnly = filterTransactions(SAMPLE_TX, DEFAULT_CATEGORIES, {
    timeframe: 'week',
    referenceDate: REF_DATE,
  });
  assert.equal(weekOnly.length, 2);

  const searched = filterTransactions(SAMPLE_TX, DEFAULT_CATEGORIES, {
    search: 'fresh',
    paymentMode: 'Card',
  });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, '2');
});

test('groupTransactionsByDate groups Today, Yesterday, and Earlier accurately', () => {
  const groups = groupTransactionsByDate(SAMPLE_TX, REF_DATE);
  assert.deepEqual(
    groups.map((g) => g.title),
    ['Today', 'Yesterday', 'Earlier']
  );
  assert.equal(groups[0].totalExpense, 500);
  assert.equal(groups[2].totalIncome, 20000);
});

test('buildCategoryBreakdown and buildDailyTrend aggregate expense totals accurately', () => {
  const breakdown = buildCategoryBreakdown(SAMPLE_TX, DEFAULT_CATEGORIES);
  assert.equal(breakdown.length, 3);
  assert.equal(breakdown[0].category.id, 'bills');
  assert.equal(breakdown[0].total, 4000);

  const weekTrend = buildDailyTrend(SAMPLE_TX, 'week', undefined, REF_DATE);
  assert.equal(weekTrend.length, 7);
  assert.equal(weekTrend[weekTrend.length - 1].expense, 500);
  assert.equal(weekTrend[weekTrend.length - 2].expense, 1500);
});

test('buildTransactionsCsv escapes commas safely', () => {
  const csv = buildTransactionsCsv([SAMPLE_TX[1]], DEFAULT_CATEGORIES);
  assert.match(csv, /"Fresh market, greens"/);
});
