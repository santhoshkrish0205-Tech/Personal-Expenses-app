import { useRef, useState } from 'react';
import {
  Check,
  Database,
  Download,
  FileSpreadsheet,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORY_COLOR_SWATCHES, CURRENCIES } from '../constants/defaults';
import type {
  AppSettings,
  Category,
  CategoryIconKey,
  CurrencyCode,
  Transaction,
  TransactionType,
} from '../types';
import { buildTransactionsCsv, formatCurrency } from '../utils/analytics';
import {
  createBackupPayload,
  parseAndValidateBackup,
  triggerFileDownload,
} from '../utils/backup';
import { CATEGORY_ICON_KEYS, CategoryIcon } from './CategoryIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  transactions: Transaction[];
  categories: Category[];
  storageEngine: 'indexeddb' | 'localstorage';
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onCreateCategory: (cat: Omit<Category, 'id'>) => Category;
  onDeleteCategory: (categoryId: string) => void;
  onRestoreBackup: (data: {
    transactions: Transaction[];
    categories: Category[];
    settings: AppSettings;
  }) => void;
  onLoadDemoData: () => void;
  onClearDemoData: () => void;
  onClearAllData: () => void;
  onNotify: (message: string, tone?: 'default' | 'error') => void;
  hasDemoData: boolean;
}

export function SettingsView({
  settings,
  transactions,
  categories,
  storageEngine,
  onUpdateSettings,
  onCreateCategory,
  onDeleteCategory,
  onRestoreBackup,
  onLoadDemoData,
  onClearDemoData,
  onClearAllData,
  onNotify,
  hasDemoData,
}: SettingsViewProps) {
  const [budgetInput, setBudgetInput] = useState(String(settings.monthlyBudget));
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [catIcon, setCatIcon] = useState<CategoryIconKey>('coffee');
  const [catColor, setCatColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [catBudget, setCatBudget] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveBudget = () => {
    const val = Number(budgetInput);
    if (!Number.isFinite(val) || val < 0) {
      onNotify('Enter a valid monthly budget amount.', 'error');
      return;
    }
    onUpdateSettings({ monthlyBudget: Math.round(val) });
    onNotify(`Monthly budget updated to ${formatCurrency(Math.round(val), settings.currency)}.`);
  };

  const handleExportJson = () => {
    const payload = createBackupPayload(transactions, categories, settings);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `copper-ledger-backup-${stamp}.json`,
      'application/json'
    );
    onNotify('JSON backup exported.');
  };

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(transactions, categories);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(csv, `copper-ledger-expenses-${stamp}.csv`, 'text/csv;charset=utf-8;');
    onNotify('CSV spreadsheet exported.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (!result.ok || !result.data) {
        onNotify(result.error ?? 'Could not import backup.', 'error');
        return;
      }
      onRestoreBackup(result.data);
      setBudgetInput(String(result.data.settings.monthlyBudget));
      onNotify(`Imported ${result.data.transactions.length} entries.`);
    } catch {
      onNotify('Failed to read backup file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddCategory = () => {
    const trimmed = catName.trim();
    if (!trimmed) return;
    onCreateCategory({
      name: trimmed.slice(0, 24),
      icon: catIcon,
      color: catColor,
      type: catType,
      monthlyBudget: Math.max(0, Number(catBudget) || 0),
      isDefault: false,
    });
    setCatName('');
    setCatBudget('');
    onNotify(`Category "${trimmed}" added.`);
  };

  const customCategories = categories.filter((c) => !c.isDefault);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left column: Preferences & Budget */}
      <div className="lg:col-span-6 space-y-5">
        {/* Appearance & Theme */}
        <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Appearance
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              Switch between Espresso Obsidian and Warm Parchment
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              aria-pressed={settings.theme === 'dark'}
              className={`flex items-center justify-center gap-2 rounded-2xl border py-3 px-4 text-[13px] font-semibold transition-colors min-h-[48px] ${
                settings.theme === 'dark'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Obsidian Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              aria-pressed={settings.theme === 'light'}
              className={`flex items-center justify-center gap-2 rounded-2xl border py-3 px-4 text-[13px] font-semibold transition-colors min-h-[48px] ${
                settings.theme === 'light'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Warm Light</span>
            </button>
          </div>
        </section>

        {/* Currency & Monthly Budget */}
        <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-5">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Currency &amp; Monthly Budget
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              Drives Safe-to-Spend Today and progress alerts
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
              const cfg = CURRENCIES[code];
              const active = settings.currency === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ currency: code });
                    onNotify(`Currency switched to ${code}.`);
                  }}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-2xl border py-2.5 px-2 transition-colors min-h-[56px] ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="text-[17px] font-bold">{cfg.symbol}</span>
                  <span className="text-[11px] font-semibold">{code}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-end gap-2.5">
            <div className="flex-1">
              <label
                htmlFor="monthly-budget-input"
                className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Monthly budget target ({CURRENCIES[settings.currency].symbol})
              </label>
              <input
                id="monthly-budget-input"
                type="number"
                min={0}
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveBudget();
                }}
                className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-[15px] font-semibold text-[var(--text-primary)] tabular-nums min-h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveBudget}
              className="flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-ink)] px-4 py-2.5 text-[13px] font-semibold min-h-[44px] whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>Save</span>
            </button>
          </div>
        </section>

        {/* Custom Category Manager */}
        <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Custom categories
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              Personalize labels for your daily expenses or income
            </p>
          </div>

          <div className="space-y-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category name"
                aria-label="Custom category name"
                maxLength={24}
                className="sm:col-span-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] min-h-[40px]"
              />
              <select
                value={catType}
                onChange={(e) => setCatType(e.target.value as TransactionType)}
                aria-label="Category type"
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-2 text-[13px] text-[var(--text-primary)] min-h-[40px]"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {CATEGORY_ICON_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCatIcon(key)}
                  aria-label={`Select icon ${key}`}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    catIcon === key
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <CategoryIcon name={key} className="w-4 h-4" />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 p-1">
                {CATEGORY_COLOR_SWATCHES.slice(0, 7).map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => setCatColor(sw)}
                    aria-label={`Select color ${sw}`}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      catColor === sw
                        ? 'scale-110 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-canvas)]'
                        : ''
                    }`}
                    style={{ backgroundColor: sw }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {catType === 'expense' && (
                  <input
                    type="number"
                    min={0}
                    value={catBudget}
                    onChange={(e) => setCatBudget(e.target.value)}
                    placeholder="Monthly limit"
                    aria-label="Category monthly limit"
                    className="w-28 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-2 text-[12px] text-[var(--text-primary)] tabular-nums min-h-[38px]"
                  />
                )}
                <button
                  type="button"
                  onClick={handleAddCategory}
                  disabled={!catName.trim()}
                  className="flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] px-3.5 py-2 text-[13px] font-semibold disabled:opacity-40 min-h-[38px] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>

          {customCategories.length > 0 && (
            <div className="space-y-1.5">
              {customCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-canvas)] px-3 py-2"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                      style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {cat.name}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] capitalize">
                      · {cat.type}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    aria-label={`Delete category ${cat.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-expense)] hover:bg-[var(--accent-expense-soft)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right column: Local Backup, Install PWA & Danger Zone */}
      <div className="lg:col-span-6 space-y-5">
        {/* Local Data Ownership & Backup */}
        <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Local backup &amp; export
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
                {transactions.length} entries saved privately on this device (
                {storageEngine === 'indexeddb' ? 'IndexedDB' : 'localStorage'})
              </p>
            </div>
            <Database className="w-5 h-5 text-[var(--accent-brass)] shrink-0 mt-0.5" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] py-3 px-4 text-[13px] font-semibold text-[var(--text-primary)] transition-colors min-h-[48px]"
            >
              <Download className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] py-3 px-4 text-[13px] font-semibold text-[var(--text-primary)] transition-colors min-h-[48px]"
            >
              <FileSpreadsheet className="w-4 h-4 text-[var(--accent-income)]" />
              <span>Export CSV</span>
            </button>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="sr-only"
              aria-label="Import JSON backup file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface-hover)] border border-dashed border-[var(--border-strong)] py-3 px-4 text-[13px] font-semibold text-[var(--text-primary)] transition-colors min-h-[48px]"
            >
              <Upload className="w-4 h-4" />
              <span>Import JSON Backup</span>
            </button>
          </div>
        </section>

        {/* Install App Card */}
        <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Install as mobile app
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              Works fully offline from your Android or iOS home screen
            </p>
          </div>
          <PWAInstallButton />
        </section>

        {/* Demo Data & Reset */}
        <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Sample data &amp; reset
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              Load sample entries to test analytics, or wipe everything locally
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasDemoData ? (
              <button
                type="button"
                onClick={onClearDemoData}
                className="flex items-center gap-2 rounded-xl bg-[var(--accent-brass-soft)] border border-[var(--accent-brass)]/40 text-[var(--text-primary)] px-4 py-2.5 text-[13px] font-semibold min-h-[44px]"
              >
                <Trash2 className="w-4 h-4 text-[var(--accent-brass)]" />
                <span>Clear Demo Data</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onLoadDemoData}
                className="flex items-center gap-2 rounded-xl bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-4 py-2.5 text-[13px] font-semibold min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Load Sample Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="flex items-center gap-2 rounded-xl bg-[var(--accent-expense-soft)] border border-[var(--accent-expense)]/35 text-[var(--accent-expense)] px-4 py-2.5 text-[13px] font-semibold min-h-[44px]"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Data</span>
            </button>
          </div>

          {showClearConfirm && (
            <div
              className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--accent-expense)]/40 p-4 space-y-3"
              role="alertdialog"
              aria-label="Confirm clearing all data"
            >
              <p className="text-[13px] font-medium text-[var(--text-primary)]">
                Delete all {transactions.length} transactions from this device? Export a JSON backup first if you want to keep a copy.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setShowClearConfirm(false);
                  }}
                  className="rounded-xl bg-[var(--accent-expense)] text-white px-4 py-2 text-[13px] font-semibold min-h-[40px]"
                >
                  Yes, clear all
                </button>
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-4 py-2 text-[13px] font-semibold min-h-[40px]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
