import { motion } from 'framer-motion';
import type { CategoryBreakdownItem, CurrencyCode } from '../types';
import { formatCurrency } from '../utils/analytics';

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalSpent: number;
  currency: CurrencyCode;
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export function CategoryDonutChart({
  items,
  totalSpent,
  currency,
  selectedCategoryId,
  onSelectCategory,
}: CategoryDonutChartProps) {
  const size = 216;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const selectedItem = selectedCategoryId
    ? items.find((i) => i.category.id === selectedCategoryId) ?? null
    : null;

  if (items.length === 0 || totalSpent <= 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <svg width={180} height={180} viewBox="0 0 180 180" className="opacity-35">
          <circle
            cx={90}
            cy={90}
            r={68}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth={20}
            strokeDasharray="6 6"
          />
        </svg>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">No expenses in this period</p>
      </div>
    );
  }

  let runningOffset = 0;
  const gap = items.length > 1 ? 3 : 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label="Spending breakdown by category"
        >
          {/* Base track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-surface-muted)"
            strokeWidth={strokeWidth}
          />
          {items.map((item, idx) => {
            const fraction = item.total / totalSpent;
            const rawLen = fraction * circumference;
            const segLen = Math.max(0, rawLen - gap);
            const dashOffset = -runningOffset;
            runningOffset += rawLen;

            const isSelected = selectedCategoryId === item.category.id;
            const isDimmed = selectedCategoryId !== null && !isSelected;

            return (
              <motion.circle
                key={item.category.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.category.color}
                strokeWidth={isSelected ? strokeWidth + 6 : strokeWidth}
                strokeLinecap="butt"
                strokeDasharray={`${segLen} ${circumference}`}
                strokeDashoffset={dashOffset}
                initial={{ strokeDasharray: `0 ${circumference}`, opacity: 0.4 }}
                animate={{
                  strokeDasharray: `${segLen} ${circumference}`,
                  opacity: isDimmed ? 0.3 : 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 220,
                  damping: 26,
                  delay: idx * 0.04,
                }}
                className="cursor-pointer transition-opacity focus:outline-none"
                role="button"
                tabIndex={0}
                aria-label={`${item.category.name}: ${formatCurrency(item.total, currency)} (${item.sharePercent}%)`}
                aria-pressed={isSelected}
                onClick={() =>
                  onSelectCategory(isSelected ? null : item.category.id)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCategory(isSelected ? null : item.category.id);
                  }
                }}
              />
            );
          })}
        </svg>

        {/* Center total or selected category */}
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className="absolute inset-0 m-auto flex h-32 w-32 flex-col items-center justify-center rounded-full text-center px-2"
          aria-label={selectedItem ? `Clear ${selectedItem.category.name} filter` : 'Total spent'}
        >
          <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate max-w-[110px]">
            {selectedItem ? selectedItem.category.name : 'Total spent'}
          </span>
          <span className="mt-0.5 text-[20px] font-bold text-[var(--text-primary)] tabular-nums leading-tight">
            {formatCurrency(selectedItem ? selectedItem.total : totalSpent, currency, {
              compact: (selectedItem ? selectedItem.total : totalSpent) >= 100000,
            })}
          </span>
          <span className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            {selectedItem ? `${selectedItem.sharePercent}% · Tap to reset` : `${items.length} categories`}
          </span>
        </button>
      </div>

      {/* Interactive legend */}
      <div className="mt-5 grid w-full grid-cols-2 gap-x-3 gap-y-2">
        {items.map((item) => {
          const isSelected = selectedCategoryId === item.category.id;
          return (
            <button
              key={item.category.id}
              type="button"
              onClick={() => onSelectCategory(isSelected ? null : item.category.id)}
              aria-pressed={isSelected}
              className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors min-h-[40px] ${
                isSelected
                  ? 'bg-[var(--bg-surface-elevated)] ring-1 ring-[var(--accent-primary)]'
                  : 'hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.category.color }}
                  aria-hidden="true"
                />
                <span className="text-[12px] font-medium text-[var(--text-primary)] truncate">
                  {item.category.name}
                </span>
              </span>
              <span className="text-[12px] text-[var(--text-secondary)] tabular-nums shrink-0">
                {Math.round(item.sharePercent)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
