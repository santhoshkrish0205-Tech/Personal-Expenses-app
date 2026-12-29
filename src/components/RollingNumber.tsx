import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import type { CurrencyCode } from '../types';
import { formatCurrency } from '../utils/analytics';

interface RollingNumberProps {
  value: number;
  currency: CurrencyCode;
  className?: string;
  signed?: boolean;
  compact?: boolean;
}

export function RollingNumber({
  value,
  currency,
  className = '',
  signed = false,
  compact = false,
}: RollingNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    prevRef.current = value;

    if (prefersReducedMotion || start === value) {
      setDisplayValue(value);
      return;
    }

    const controls = animate(start, value, {
      type: 'spring',
      stiffness: 320,
      damping: 32,
      mass: 0.7,
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest * 100) / 100);
      },
      onComplete: () => {
        setDisplayValue(value);
      },
    });

    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatCurrency(displayValue, currency, { signed, compact })}
    </span>
  );
}
