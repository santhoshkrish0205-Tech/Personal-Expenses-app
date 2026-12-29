import type { AppSettings, Category, CurrencyCode, PaymentMode, Transaction } from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  defaultBudget: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'Indian Rupee',
    locale: 'en-IN',
    defaultBudget: 35000,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'US Dollar',
    locale: 'en-US',
    defaultBudget: 2400,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'Euro',
    locale: 'de-DE',
    defaultBudget: 2200,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'British Pound',
    locale: 'en-GB',
    defaultBudget: 1900,
  },
};

export const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Cash', 'Card', 'Bank'];

export const CATEGORY_COLOR_SWATCHES = [
  '#D97742', // Burnished Copper
  '#D8A84E', // Antique Brass
  '#4F9D75', // Forest Jade
  '#D65A5A', // Crimson Clay
  '#8C7A6B', // Warm Umber
  '#6E8A99', // Muted Slate Blue
  '#A66E5A', // Terracotta Rust
  '#7D8F69', // Sage Olive
  '#9E7B9B', // Dusty Plum
  '#B5956B', // Sandstone Gold
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food', icon: 'utensils', color: '#D97742', type: 'expense', monthlyBudget: 6500, isDefault: true },
  { id: 'transport', name: 'Transport', icon: 'car', color: '#6E8A99', type: 'expense', monthlyBudget: 3500, isDefault: true },
  { id: 'groceries', name: 'Groceries', icon: 'shopping-basket', color: '#4F9D75', type: 'expense', monthlyBudget: 8000, isDefault: true },
  { id: 'bills', name: 'Bills', icon: 'receipt', color: '#D8A84E', type: 'expense', monthlyBudget: 7000, isDefault: true },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', color: '#A66E5A', type: 'expense', monthlyBudget: 4500, isDefault: true },
  { id: 'health', name: 'Health', icon: 'heart-pulse', color: '#D65A5A', type: 'expense', monthlyBudget: 2500, isDefault: true },
  { id: 'entertainment', name: 'Entertainment', icon: 'clapperboard', color: '#9E7B9B', type: 'expense', monthlyBudget: 2000, isDefault: true },
  { id: 'misc', name: 'Misc', icon: 'tag', color: '#8C7A6B', type: 'both', monthlyBudget: 1500, isDefault: true },
  { id: 'salary', name: 'Salary', icon: 'briefcase', color: '#4F9D75', type: 'income', monthlyBudget: 0, isDefault: true },
  { id: 'freelance', name: 'Freelance', icon: 'wallet', color: '#D8A84E', type: 'income', monthlyBudget: 0, isDefault: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'INR',
  monthlyBudget: 35000,
  theme: 'dark',
  demoSeeded: false,
  demoBannerDismissed: false,
};

function makeLocalISO(now: Date, daysAgo: number, hour: number, minute: number): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0, 0);
  // Keep demo transactions inside the current calendar month where possible
  if (daysAgo > 0 && d.getMonth() !== now.getMonth()) {
    return new Date(now.getFullYear(), now.getMonth(), 1, hour, minute, 0, 0).toISOString();
  }
  return d.toISOString();
}

export function createDemoTransactions(referenceDate: Date = new Date()): Transaction[] {
  const dayOfMonth = referenceDate.getDate();
  const safeAgo = (n: number) => Math.min(n, Math.max(0, dayOfMonth - 1));

  return [
    {
      id: 'demo-1',
      type: 'expense',
      amount: 340,
      categoryId: 'food',
      paymentMode: 'UPI',
      note: 'Filter coffee & breakfast',
      timestamp: makeLocalISO(referenceDate, 0, 9, 15),
      expression: '180+160',
      isDemo: true,
    },
    {
      id: 'demo-2',
      type: 'expense',
      amount: 215,
      categoryId: 'transport',
      paymentMode: 'UPI',
      note: 'Metro & auto commute',
      timestamp: makeLocalISO(referenceDate, 0, 13, 40),
      isDemo: true,
    },
    {
      id: 'demo-3',
      type: 'expense',
      amount: 1480,
      categoryId: 'groceries',
      paymentMode: 'Card',
      note: 'Weekly fresh produce & oats',
      timestamp: makeLocalISO(referenceDate, safeAgo(1), 18, 20),
      expression: '640+840',
      isDemo: true,
    },
    {
      id: 'demo-4',
      type: 'expense',
      amount: 890,
      categoryId: 'food',
      paymentMode: 'Card',
      note: 'Dinner at South Indian kitchen',
      timestamp: makeLocalISO(referenceDate, safeAgo(1), 21, 5),
      isDemo: true,
    },
    {
      id: 'demo-5',
      type: 'income',
      amount: 58000,
      categoryId: 'salary',
      paymentMode: 'Bank',
      note: 'Monthly salary credit',
      timestamp: makeLocalISO(referenceDate, safeAgo(Math.max(1, dayOfMonth - 2)), 10, 0),
      isDemo: true,
    },
    {
      id: 'demo-6',
      type: 'expense',
      amount: 3250,
      categoryId: 'bills',
      paymentMode: 'Bank',
      note: 'Electricity & broadband',
      timestamp: makeLocalISO(referenceDate, safeAgo(3), 11, 10),
      expression: '2150+1100',
      isDemo: true,
    },
    {
      id: 'demo-7',
      type: 'expense',
      amount: 1799,
      categoryId: 'shopping',
      paymentMode: 'Card',
      note: 'Running socks & desk lamp',
      timestamp: makeLocalISO(referenceDate, safeAgo(4), 16, 45),
      isDemo: true,
    },
    {
      id: 'demo-8',
      type: 'expense',
      amount: 650,
      categoryId: 'health',
      paymentMode: 'UPI',
      note: 'Pharmacy vitamins',
      timestamp: makeLocalISO(referenceDate, safeAgo(5), 14, 15),
      isDemo: true,
    },
    {
      id: 'demo-9',
      type: 'expense',
      amount: 920,
      categoryId: 'entertainment',
      paymentMode: 'UPI',
      note: 'Evening cinema tickets',
      timestamp: makeLocalISO(referenceDate, safeAgo(6), 19, 30),
      expression: '460×2',
      isDemo: true,
    },
    {
      id: 'demo-10',
      type: 'income',
      amount: 6500,
      categoryId: 'freelance',
      paymentMode: 'Bank',
      note: 'UI design consultation',
      timestamp: makeLocalISO(referenceDate, safeAgo(7), 15, 0),
      isDemo: true,
    },
    {
      id: 'demo-11',
      type: 'expense',
      amount: 2180,
      categoryId: 'groceries',
      paymentMode: 'UPI',
      note: 'Pantry restock & olive oil',
      timestamp: makeLocalISO(referenceDate, safeAgo(8), 17, 5),
      isDemo: true,
    },
    {
      id: 'demo-12',
      type: 'expense',
      amount: 1240,
      categoryId: 'transport',
      paymentMode: 'Card',
      note: 'Fuel refill',
      timestamp: makeLocalISO(referenceDate, safeAgo(10), 8, 50),
      isDemo: true,
    },
  ];
}
