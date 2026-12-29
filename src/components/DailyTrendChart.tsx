import { useState } from 'react';
import { motion } from 'framer-motion';
import type { CurrencyCode, DailyTrendPoint } from '../types';
import { formatCurrency } from '../utils/analytics';

interface DailyTrendChartProps {
  points: DailyTrendPoint[];
  currency: CurrencyCode;
}

export function DailyTrendChart({ points, currency }: DailyTrendChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const maxExpense = Math.max(...points.map((p) => p.expense), 0);

  const activePoint =
    (activeKey ? points.find((p) => p.dateKey === activeKey) : null) ??
    points.reduce<DailyTrendPoint | null>(
      (best, cur) => (!best || cur.expense > best.expense ? cur : best),
      null
    );

  if (points.length === 0 || maxExpense <= 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <p className="text-sm text-[var(--text-secondary)]">No daily spending to chart yet</p>
      </div>
    );
  }

  // Keep axis ticks airy when displaying a full month
  const labelStep = points.length > 18 ? 5 : points.length > 10 ? 3 : 1;

  return (
    <div className="flex flex-col">
      {/* Live tooltip header readout */}
      <div className="mb-4 flex items-baseline justify-between gap-2 rounded-2xl bg-[var(--bg-surface-muted)] px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
            {activeKey ? activePoint?.label : 'Highest day · ' + (activePoint?.label ?? '')}
          </p>
          <p className="text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
            {formatCurrency(activePoint?.expense ?? 0, currency)}
          </p>
        </div>
        <p className="text-[12px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap shrink-0">
          {activePoint?.count ?? 0} {(activePoint?.count ?? 0) === 1 ? 'entry' : 'entries'}
        </p>
      </div>

      {/* Bars */}
      <div className="relative h-44 flex items-end gap-1 sm:gap-1.5 pt-3 pb-1 border-b border-[var(--border-subtle)]">
        {/* Subtle horizontal midline */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--border-subtle)]"
          aria-hidden="true"
        />

        {points.map((point, idx) => {
          const heightRatio = maxExpense > 0 ? point.expense / maxExpense : 0;
          const isSelected = activeKey === point.dateKey;
          const isPeak = !activeKey && activePoint?.dateKey === point.dateKey;
          const barColor =
            isSelected || isPeak ? 'var(--accent-primary)' : 'var(--accent-copper-soft)';
          const solidColor =
            point.expense > 0
              ? isSelected || isPeak
                ? 'var(--accent-primary)'
                : 'var(--accent-brass)'
              : 'var(--bg-surface-muted)';

          return (
            <button
              key={point.dateKey}
              type="button"
              onMouseEnter={() => setActiveKey(point.dateKey)}
              onFocus={() => setActiveKey(point.dateKey)}
              onClick={() => setActiveKey(isSelected ? null : point.dateKey)}
              aria-label={`${point.label}: ${formatCurrency(point.expense, currency)}`}
              className="group relative flex-1 h-full flex flex-col justify-end items-center min-w-[6px] focus:outline-none"
            >
              <motion.div
                initial={{ scaleY: 0 }}
                animate={{
                  scaleY: point.expense > 0 ? Math.max(0.06, heightRatio) : 0.03,
                  opacity: isSelected || isPeak || !activeKey ? (point.expense > 0 ? 1 : 0.45) : 0.5,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 26,
                  delay: Math.min(idx * 0.015, 0.25),
                }}
                style={{
                  transformOrigin: 'bottom',
                  backgroundColor: point.expense > 0 ? solidColor : barColor,
                }}
                className="w-full max-w-[26px] h-full rounded-t-lg transition-opacity"
              />
            </button>
          );
        })}
      </div>

      {/* X-axis labels */}
      <div className="mt-2 flex items-center gap-1 sm:gap-1.5">
        {points.map((point, idx) => {
          const showLabel = idx % labelStep === 0 || idx === points.length - 1;
          return (
            <span
              key={point.dateKey}
              className="flex-1 text-center text-[10px] font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap"
            >
              {showLabel ? point.shortLabel : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
}
