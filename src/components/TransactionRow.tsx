import { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import type { Category, CurrencyCode, Transaction } from '../types';
import { formatCurrency } from '../utils/analytics';
import { CategoryIcon } from './CategoryIcon';

interface TransactionRowProps {
  transaction: Transaction;
  category: Category | undefined;
  currency: CurrencyCode;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  index?: number;
}

export function TransactionRow({
  transaction,
  category,
  currency,
  onEdit,
  onDelete,
  index = 0,
}: TransactionRowProps) {
  const x = useMotionValue(0);
  const deleteBgOpacity = useTransform(x, [-110, -24, 0], [1, 0.85, 0]);
  const deleteIconScale = useTransform(x, [-110, -56, 0], [1.05, 0.96, 0.8]);
  const isDraggingRef = useRef(false);
  const [swipedOpen, setSwipedOpen] = useState(false);

  const isIncome = transaction.type === 'income';
  const title = transaction.note.trim() || category?.name || (isIncome ? 'Income' : 'Expense');
  const timeLabel = new Date(transaction.timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateLabel = new Date(transaction.timestamp).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });

  const handleDragStart = () => {
    isDraggingRef.current = true;
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    if (info.offset.x < -118 || info.velocity.x < -550) {
      onDelete(transaction);
      return;
    }
    if (info.offset.x < -44) {
      setSwipedOpen(true);
    } else {
      setSwipedOpen(false);
    }
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 60);
  };

  const handleRowClick = () => {
    if (isDraggingRef.current) return;
    if (swipedOpen) {
      setSwipedOpen(false);
      return;
    }
    onEdit(transaction);
  };

  const iconColor = category?.color ?? (isIncome ? '#4F9D75' : '#D97742');

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -48, transition: { duration: 0.18 } }}
      transition={{
        type: 'spring',
        stiffness: 350,
        damping: 28,
        delay: Math.min(index * 0.025, 0.18),
      }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Revealed swipe-left delete background */}
      <motion.div
        style={{ opacity: deleteBgOpacity }}
        className="absolute inset-0 flex items-center justify-end pr-4 rounded-2xl bg-[var(--accent-expense)]"
        aria-hidden={!swipedOpen}
      >
        <motion.button
          type="button"
          style={{ scale: deleteIconScale }}
          onClick={() => onDelete(transaction)}
          tabIndex={swipedOpen ? 0 : -1}
          aria-hidden={!swipedOpen}
          aria-label={`Delete '${title}'`}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white min-h-[44px]"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete</span>
        </motion.button>
      </motion.div>

      {/* Foreground interactive row */}
      <motion.div
        style={{ x }}
        animate={{ x: swipedOpen ? -88 : 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -140, right: 0 }}
        dragElastic={{ left: 0.25, right: 0.05 }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className="group relative flex items-center gap-3 px-3.5 py-3 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] transition-colors rounded-2xl min-h-[64px]"
      >
        <button
          type="button"
          onClick={handleRowClick}
          className="flex flex-1 items-center gap-3 min-w-0 text-left"
          aria-label={`Edit ${title}, ${formatCurrency(transaction.amount, currency)}`}
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${iconColor}22`, color: iconColor }}
          >
            <CategoryIcon name={category?.icon ?? 'tag'} className="w-[18px] h-[18px]" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate leading-snug">
              {title}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)] truncate">
              <span className="truncate">{category?.name ?? 'Other'}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{transaction.paymentMode}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">
                {dateLabel}, {timeLabel}
              </span>
            </p>
          </div>

          <div className="text-right shrink-0 pl-2">
            <p
              className={`text-[14px] font-semibold tabular-nums whitespace-nowrap ${
                isIncome ? 'text-[var(--accent-income)]' : 'text-[var(--text-primary)]'
              }`}
            >
              {isIncome ? '+' : '−'}
              {formatCurrency(transaction.amount, currency)}
            </p>
            {transaction.expression && (
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums truncate max-w-[110px]">
                {transaction.expression}
              </p>
            )}
          </div>
        </button>

        {/* Subtle desktop/keyboard accessible delete button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(transaction);
          }}
          aria-label={`Delete '${title}'`}
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-xl text-[var(--text-muted)] hover:text-[var(--accent-expense)] hover:bg-[var(--accent-expense-soft)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-all shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </motion.div>
    </motion.div>
  );
}
