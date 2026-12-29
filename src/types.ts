export type TransactionType = 'expense' | 'income';

export type PaymentMode = 'UPI' | 'Cash' | 'Card' | 'Bank';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type ThemeMode = 'dark' | 'light';

export type TimeframeKey = 'today' | 'week' | 'month' | 'custom';

export type TabKey = 'home' | 'analytics' | 'history' | 'settings';

export type CategoryIconKey =
  | 'utensils'
  | 'car'
  | 'shopping-basket'
  | 'receipt'
  | 'shopping-bag'
  | 'heart-pulse'
  | 'clapperboard'
  | 'wallet'
  | 'coffee'
  | 'home'
  | 'briefcase'
  | 'sparkles'
  | 'plane'
  | 'book'
  | 'smartphone'
  | 'tag';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
  type: TransactionType | 'both';
  monthlyBudget: number;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  paymentMode: PaymentMode;
  note: string;
  timestamp: string; // ISO string
  expression?: string; // optional calc expression used to arrive at amount
  isDemo?: boolean;
}

export interface AppSettings {
  currency: CurrencyCode;
  monthlyBudget: number;
  theme: ThemeMode;
  demoSeeded: boolean;
  demoBannerDismissed: boolean;
}

export interface CustomDateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  app: 'copper-ledger';
  settings: AppSettings;
  categories: Category[];
  transactions: Transaction[];
}

export interface BudgetStatus {
  ratio: number; // 0..∞
  percent: number; // clamped 0..100 for bar width
  rawPercent: number; // actual rounded percent
  tone: 'healthy' | 'warning' | 'critical';
  label: string;
}

export interface CategoryBreakdownItem {
  category: Category;
  total: number;
  count: number;
  sharePercent: number;
  budget: number;
  budgetStatus: BudgetStatus;
}

export interface DailyTrendPoint {
  dateKey: string; // YYYY-MM-DD
  label: string;
  shortLabel: string;
  expense: number;
  income: number;
  count: number;
}
