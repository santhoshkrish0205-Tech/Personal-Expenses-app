import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/defaults';
import type {
  AppSettings,
  BackupPayload,
  Category,
  CurrencyCode,
  PaymentMode,
  Transaction,
} from '../types';

const VALID_CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];
const VALID_PAYMENTS: PaymentMode[] = ['UPI', 'Cash', 'Card', 'Bank'];

export function createBackupPayload(
  transactions: Transaction[],
  categories: Category[],
  settings: AppSettings
): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'copper-ledger',
    settings,
    categories,
    transactions,
  };
}

export interface BackupValidationResult {
  ok: boolean;
  error?: string;
  data?: {
    transactions: Transaction[];
    categories: Category[];
    settings: AppSettings;
  };
}

export function parseAndValidateBackup(rawJson: string): BackupValidationResult {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'Backup file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file format.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.transactions)) {
    return { ok: false, error: 'Missing transactions list in backup.' };
  }

  const transactions: Transaction[] = [];
  for (const item of obj.transactions) {
    if (!item || typeof item !== 'object') continue;
    const tx = item as Record<string, unknown>;
    const amount = Number(tx.amount);
    const type = tx.type === 'income' ? 'income' : tx.type === 'expense' ? 'expense' : null;
    const timestamp = typeof tx.timestamp === 'string' && !Number.isNaN(Date.parse(tx.timestamp))
      ? tx.timestamp
      : null;

    if (!type || !Number.isFinite(amount) || amount <= 0 || !timestamp) {
      return { ok: false, error: 'One or more transactions have invalid values.' };
    }

    const paymentMode: PaymentMode = VALID_PAYMENTS.includes(tx.paymentMode as PaymentMode)
      ? (tx.paymentMode as PaymentMode)
      : 'UPI';

    transactions.push({
      id: typeof tx.id === 'string' && tx.id ? tx.id : `imp-${Date.now()}-${transactions.length}`,
      type,
      amount: Math.round(amount * 100) / 100,
      categoryId: typeof tx.categoryId === 'string' && tx.categoryId ? tx.categoryId : 'misc',
      paymentMode,
      note: typeof tx.note === 'string' ? tx.note.slice(0, 140) : '',
      timestamp,
      expression: typeof tx.expression === 'string' ? tx.expression.slice(0, 64) : undefined,
      isDemo: Boolean(tx.isDemo),
    });
  }

  let categories: Category[] = DEFAULT_CATEGORIES;
  if (Array.isArray(obj.categories) && obj.categories.length > 0) {
    const validCats: Category[] = [];
    for (const item of obj.categories) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      if (typeof c.id !== 'string' || typeof c.name !== 'string' || !c.id.trim() || !c.name.trim()) {
        continue;
      }
      validCats.push({
        id: c.id.trim(),
        name: c.name.trim().slice(0, 32),
        icon: (typeof c.icon === 'string' ? c.icon : 'tag') as Category['icon'],
        color: typeof c.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : '#D97742',
        type: c.type === 'income' || c.type === 'expense' || c.type === 'both' ? c.type : 'expense',
        monthlyBudget: Math.max(0, Number.isFinite(Number(c.monthlyBudget)) ? Number(c.monthlyBudget) : 0),
        isDefault: Boolean(c.isDefault),
      });
    }
    if (validCats.length > 0) categories = validCats;
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;
  const settings: AppSettings = {
    currency: VALID_CURRENCIES.includes(rawSettings.currency as CurrencyCode)
      ? (rawSettings.currency as CurrencyCode)
      : DEFAULT_SETTINGS.currency,
    monthlyBudget:
      Number.isFinite(Number(rawSettings.monthlyBudget)) && Number(rawSettings.monthlyBudget) >= 0
        ? Number(rawSettings.monthlyBudget)
        : DEFAULT_SETTINGS.monthlyBudget,
    theme: rawSettings.theme === 'light' ? 'light' : 'dark',
    demoSeeded: true,
    demoBannerDismissed: Boolean(rawSettings.demoBannerDismissed),
  };

  return {
    ok: true,
    data: { transactions, categories, settings },
  };
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
