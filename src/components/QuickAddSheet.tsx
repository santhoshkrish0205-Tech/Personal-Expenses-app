import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Check, Delete, Plus, Trash2, X } from 'lucide-react';
import { CATEGORY_COLOR_SWATCHES, CURRENCIES, PAYMENT_MODES } from '../constants/defaults';
import type {
  Category,
  CategoryIconKey,
  CurrencyCode,
  PaymentMode,
  Transaction,
  TransactionType,
} from '../types';
import { toLocalDateTimeInput } from '../utils/analytics';
import {
  applyCalculatorKey,
  evaluateExpression,
  formatCalcNumber,
  hasOperators,
} from '../utils/calculator';
import { CATEGORY_ICON_KEYS, CategoryIcon } from './CategoryIcon';

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
  onDelete?: (tx: Transaction) => void;
  onCreateCategory: (cat: Omit<Category, 'id'>) => Category;
  categories: Category[];
  currency: CurrencyCode;
  editingTransaction?: Transaction | null;
}

const KEY_ROWS: Array<Array<{ label: string; value: string; kind: 'num' | 'op' | 'clear' | 'back' | 'eq' }>> = [
  [
    { label: 'C', value: 'C', kind: 'clear' },
    { label: '÷', value: '÷', kind: 'op' },
    { label: '×', value: '×', kind: 'op' },
    { label: '⌫', value: 'BACKSPACE', kind: 'back' },
  ],
  [
    { label: '7', value: '7', kind: 'num' },
    { label: '8', value: '8', kind: 'num' },
    { label: '9', value: '9', kind: 'num' },
    { label: '−', value: '-', kind: 'op' },
  ],
  [
    { label: '4', value: '4', kind: 'num' },
    { label: '5', value: '5', kind: 'num' },
    { label: '6', value: '6', kind: 'num' },
    { label: '+', value: '+', kind: 'op' },
  ],
  [
    { label: '1', value: '1', kind: 'num' },
    { label: '2', value: '2', kind: 'num' },
    { label: '3', value: '3', kind: 'num' },
    { label: '=', value: '=', kind: 'eq' },
  ],
];

export function QuickAddSheet({
  open,
  onClose,
  onSave,
  onDelete,
  onCreateCategory,
  categories,
  currency,
  editingTransaction,
}: QuickAddSheetProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [expression, setExpression] = useState('');
  const [categoryId, setCategoryId] = useState('food');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [note, setNote] = useState('');
  const [dateTimeValue, setDateTimeValue] = useState(toLocalDateTimeInput());
  const [formError, setFormError] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Inline custom category creator state
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconKey>('coffee');
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLOR_SWATCHES[0]);

  const currencySymbol = CURRENCIES[currency].symbol;

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setShowNewCat(false);
    setShowDatePicker(false);

    if (editingTransaction) {
      setType(editingTransaction.type);
      setExpression(formatCalcNumber(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
      setPaymentMode(editingTransaction.paymentMode);
      setNote(editingTransaction.note);
      setDateTimeValue(toLocalDateTimeInput(editingTransaction.timestamp));
    } else {
      setType('expense');
      setExpression('');
      const firstExpense = categories.find((c) => c.type === 'expense' || c.type === 'both');
      setCategoryId(firstExpense?.id ?? categories[0]?.id ?? 'misc');
      setPaymentMode('UPI');
      setNote('');
      setDateTimeValue(toLocalDateTimeInput());
    }
  }, [open, editingTransaction, categories]);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.type === 'both' || c.type === type),
    [categories, type]
  );

  // Ensure selected category fits the selected type
  useEffect(() => {
    if (!visibleCategories.some((c) => c.id === categoryId) && visibleCategories[0]) {
      setCategoryId(visibleCategories[0].id);
    }
  }, [visibleCategories, categoryId]);

  const evaluation = useMemo(() => evaluateExpression(expression), [expression]);
  const isCompound = hasOperators(expression);

  const handleKeyPress = (value: string) => {
    setFormError(null);
    if (value === '=') {
      if (!evaluation.ok) {
        setFormError(evaluation.error ?? 'Invalid expression');
        return;
      }
      setExpression(applyCalculatorKey(expression, '='));
      return;
    }
    setExpression((prev) => applyCalculatorKey(prev, value));
  };

  // Keyboard support on desktop while the sheet is open
  useEffect(() => {
    if (!open || showNewCat) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingField =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (isTypingField) return;

      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === '+') {
        e.preventDefault();
        handleKeyPress('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleKeyPress('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleKeyPress('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleKeyPress('÷');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyPress('BACKSPACE');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        if (hasOperators(expression)) {
          handleKeyPress('=');
        } else {
          handleSubmit();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleCreateCategorySubmit = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const created = onCreateCategory({
      name: trimmed.slice(0, 24),
      icon: newCatIcon,
      color: newCatColor,
      type,
      monthlyBudget: 0,
      isDefault: false,
    });
    setCategoryId(created.id);
    setNewCatName('');
    setShowNewCat(false);
  };

  const handleSubmit = () => {
    if (!evaluation.ok) {
      setFormError(evaluation.error ?? 'Check your calculation');
      return;
    }
    const finalAmount = Math.round(evaluation.value * 100) / 100;
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
      setFormError('Enter an amount greater than 0');
      return;
    }

    const parsedDate = dateTimeValue ? new Date(dateTimeValue) : new Date();
    const safeTimestamp = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    onSave(
      {
        type,
        amount: finalAmount,
        categoryId,
        paymentMode,
        note: note.trim().slice(0, 120),
        timestamp: safeTimestamp,
        expression: isCompound ? expression.replace(/[+\-×÷]+$/, '') : undefined,
        isDemo: false,
      },
      editingTransaction?.id
    );
    onClose();
  };

  const shortDateText = useMemo(() => {
    const d = dateTimeValue ? new Date(dateTimeValue) : new Date();
    if (Number.isNaN(d.getTime())) return 'Now';
    const today = new Date();
    const isToday =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return isToday
      ? `Today, ${time}`
      : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
  }, [dateTimeValue]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end lg:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={editingTransaction ? 'Edit transaction' : 'Quick add transaction'}
        >
          {/* Scrim backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/68"
          />

          {/* Spring-animated sheet */}
          <motion.div
            initial={{ y: '100%', opacity: 0.85 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.8 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28, mass: 0.9 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 260 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 650) {
                onClose();
              }
            }}
            className="relative z-10 flex w-full max-w-[460px] max-h-[92dvh] flex-col rounded-t-[28px] lg:rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
          >
            {/* Grab handle + Header */}
            <div className="shrink-0 pt-2.5 px-5 pb-2">
              <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-[var(--border-strong)] lg:hidden" />
              <div className="flex items-center justify-between gap-3">
                {/* Expense / Income Segmented Toggle */}
                <div className="relative flex rounded-xl bg-[var(--bg-surface-muted)] p-1">
                  {(['expense', 'income'] as TransactionType[]).map((t) => {
                    const active = type === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setType(t)}
                        className={`relative z-10 px-4 py-1.5 text-[13px] font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[36px] ${
                          active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="sheet-type-indicator"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] -z-10"
                          />
                        )}
                        {t === 'expense' ? 'Expense' : 'Income'}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1">
                  {editingTransaction && onDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingTransaction);
                        onClose();
                      }}
                      aria-label="Delete transaction"
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--accent-expense)] hover:bg-[var(--accent-expense-soft)] transition-colors"
                    >
                      <Trash2 className="w-[18px] h-[18px]" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close calculator"
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable display & metadata section */}
            <div className="flex-1 overflow-y-auto px-5 pb-3 no-scrollbar">
              {/* Smart Calculator Display */}
              <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-4 py-3 text-right">
                <div className="min-h-[18px] text-[13px] font-medium text-[var(--text-secondary)] tabular-nums truncate">
                  {isCompound ? expression : editingTransaction ? 'Editing entry' : 'Tap keys to calculate'}
                </div>
                <div className="mt-0.5 flex items-baseline justify-end gap-1.5 overflow-x-auto no-scrollbar">
                  <span
                    className={`text-[22px] font-semibold ${
                      type === 'income' ? 'text-[var(--accent-income)]' : 'text-[var(--accent-primary)]'
                    }`}
                  >
                    {currencySymbol}
                  </span>
                  <span
                    data-testid="calc-display-value"
                    className="text-[36px] font-bold leading-none tracking-tight text-[var(--text-primary)] tabular-nums"
                  >
                    {!evaluation.ok
                      ? 'Error'
                      : isCompound
                        ? formatCalcNumber(evaluation.value)
                        : expression || '0'}
                  </span>
                </div>
                {formError && (
                  <p className="mt-1 text-[12px] font-medium text-[var(--accent-expense)]" role="alert">
                    {formError}
                  </p>
                )}
              </div>

              {/* Category selector pills */}
              <div className="mt-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {visibleCategories.map((cat) => {
                    const active = categoryId === cat.id;
                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setCategoryId(cat.id)}
                        aria-pressed={active}
                        className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold border transition-colors min-h-[40px] whitespace-nowrap ${
                          active
                            ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span style={{ color: cat.color }}>
                          <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                        </span>
                        <span>{cat.name}</span>
                      </motion.button>
                    );
                  })}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setShowNewCat((s) => !s)}
                    className="flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold border border-dashed border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[40px] whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New</span>
                  </motion.button>
                </div>

                {/* Inline New Category Creator */}
                <AnimatePresence>
                  {showNewCat && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="mt-2 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3 space-y-2.5"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="Category name"
                          aria-label="New category name"
                          maxLength={24}
                          className="flex-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                        <button
                          type="button"
                          onClick={handleCreateCategorySubmit}
                          disabled={!newCatName.trim()}
                          className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[13px] font-semibold disabled:opacity-40 whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {CATEGORY_ICON_KEYS.slice(0, 10).map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setNewCatIcon(key)}
                            aria-label={`Icon ${key}`}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                              newCatIcon === key
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                                : 'border-transparent text-[var(--text-secondary)]'
                            }`}
                          >
                            <CategoryIcon name={key} className="w-4 h-4" />
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 p-1">
                        {CATEGORY_COLOR_SWATCHES.slice(0, 8).map((swatch) => (
                          <button
                            key={swatch}
                            type="button"
                            onClick={() => setNewCatColor(swatch)}
                            aria-label={`Color ${swatch}`}
                            className={`h-6 w-6 rounded-full transition-transform ${
                              newCatColor === swatch ? 'scale-115 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-canvas)]' : ''
                            }`}
                            style={{ backgroundColor: swatch }}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Payment mode + Note + Date */}
              <div className="mt-2.5 flex items-center gap-1.5">
                {PAYMENT_MODES.map((mode) => {
                  const active = paymentMode === mode;
                  return (
                    <motion.button
                      key={mode}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setPaymentMode(mode)}
                      aria-pressed={active}
                      className={`flex-1 rounded-xl py-1.5 text-[12px] font-semibold transition-colors min-h-[36px] border ${
                        active
                          ? 'bg-[var(--accent-primary-soft)] text-[var(--text-primary)] border-[var(--accent-primary)]'
                          : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {mode}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add note (optional)"
                  aria-label="Transaction note"
                  maxLength={120}
                  className="flex-1 min-w-0 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] min-h-[40px]"
                />
                <button
                  type="button"
                  onClick={() => setShowDatePicker((s) => !s)}
                  aria-label="Change date and time"
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] min-h-[40px] whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{shortDateText}</span>
                </button>
              </div>

              {showDatePicker && (
                <div className="mt-2">
                  <input
                    type="datetime-local"
                    value={dateTimeValue}
                    onChange={(e) => setDateTimeValue(e.target.value)}
                    aria-label="Date and time"
                    className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3 py-2 text-[13px] text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              )}
            </div>

            {/* Tactile Inline Calculator Keypad */}
            <div className="shrink-0 bg-[var(--bg-surface-muted)] border-t border-[var(--border-subtle)] px-3.5 pt-3 pb-safe">
              <div className="grid grid-cols-4 gap-2">
                {KEY_ROWS.flat().map((key) => {
                  const isOp = key.kind === 'op';
                  const isEq = key.kind === 'eq';
                  const isClear = key.kind === 'clear';
                  const isBack = key.kind === 'back';

                  return (
                    <motion.button
                      key={key.value}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleKeyPress(key.value)}
                      aria-label={
                        isBack
                          ? 'Backspace'
                          : isClear
                            ? 'Clear'
                            : isEq
                              ? 'Equals'
                              : key.label
                      }
                      className={`flex h-[50px] items-center justify-center rounded-2xl text-[19px] font-semibold tabular-nums select-none transition-colors ${
                        isEq
                          ? 'bg-[var(--accent-brass)] text-[#12110F]'
                          : isOp
                            ? 'bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)] border border-[var(--border-subtle)]'
                            : isClear
                              ? 'bg-[var(--bg-surface-elevated)] text-[var(--accent-expense)] border border-[var(--border-subtle)]'
                              : isBack
                                ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)]'
                      }`}
                    >
                      {isBack ? <Delete className="w-5 h-5" /> : key.label}
                    </motion.button>
                  );
                })}

                {/* Bottom row: 0, ., Save Entry */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleKeyPress('0')}
                  className="flex h-[50px] items-center justify-center rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[19px] font-semibold text-[var(--text-primary)] tabular-nums"
                >
                  0
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleKeyPress('.')}
                  className="flex h-[50px] items-center justify-center rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[22px] font-semibold text-[var(--text-primary)]"
                >
                  .
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleSubmit}
                  className={`col-span-2 flex h-[50px] items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-colors ${
                    type === 'income'
                      ? 'bg-[var(--accent-income)] text-white'
                      : 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  }`}
                >
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                  <span>{editingTransaction ? 'Update Entry' : `Save ${type === 'income' ? 'Income' : 'Expense'}`}</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
