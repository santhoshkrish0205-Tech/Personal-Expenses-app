export type CalcOperator = '+' | '-' | '×' | '÷';

export interface EvalResult {
  ok: boolean;
  value: number;
  error?: string;
}

const OPERATORS: readonly string[] = ['+', '-', '×', '÷'];

export function isOperator(ch: string): ch is CalcOperator {
  return OPERATORS.includes(ch);
}

/**
 * Pure, safe arithmetic expression evaluator with standard operator precedence
 * (× and ÷ bind tighter than + and -). Zero eval / Function usage.
 */
export function evaluateExpression(raw: string): EvalResult {
  const cleaned = raw
    .replace(/\s+/g, '')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/−/g, '-');

  if (!cleaned) {
    return { ok: true, value: 0 };
  }

  // Strip a single trailing operator so live previews stay useful mid-typing
  let expr = cleaned;
  while (expr.length > 0 && isOperator(expr[expr.length - 1])) {
    expr = expr.slice(0, -1);
  }

  if (!expr) {
    return { ok: true, value: 0 };
  }

  // Tokenize numbers (including leading unary minus) and operators
  const tokens: Array<number | CalcOperator> = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    // Check for unary minus at start or immediately after an operator
    const isUnaryMinus =
      ch === '-' && (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string');

    if (isUnaryMinus || (ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = isUnaryMinus ? '-' : '';
      if (isUnaryMinus) i++;

      let dotCount = 0;
      let digitCount = 0;
      while (i < expr.length) {
        const c = expr[i];
        if (c >= '0' && c <= '9') {
          numStr += c;
          digitCount++;
          i++;
        } else if (c === '.') {
          dotCount++;
          if (dotCount > 1) {
            return { ok: false, value: 0, error: 'Invalid number' };
          }
          numStr += c;
          i++;
        } else {
          break;
        }
      }

      if (digitCount === 0) {
        return { ok: false, value: 0, error: 'Invalid number' };
      }

      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        return { ok: false, value: 0, error: 'Overflow' };
      }
      tokens.push(parsed);
      continue;
    }

    if (isOperator(ch)) {
      if (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string') {
        return { ok: false, value: 0, error: 'Invalid expression' };
      }
      tokens.push(ch);
      i++;
      continue;
    }

    return { ok: false, value: 0, error: 'Unsupported character' };
  }

  if (tokens.length === 0) {
    return { ok: true, value: 0 };
  }

  // Pass 1: evaluate × and ÷
  const additive: Array<number | '+' | '-'> = [tokens[0] as number];
  for (let idx = 1; idx < tokens.length; idx += 2) {
    const op = tokens[idx] as CalcOperator;
    const rhs = tokens[idx + 1] as number;
    if (op === '×' || op === '÷') {
      const lhs = additive.pop() as number;
      if (op === '÷') {
        if (rhs === 0) {
          return { ok: false, value: 0, error: 'Cannot divide by 0' };
        }
        additive.push(lhs / rhs);
      } else {
        additive.push(lhs * rhs);
      }
    } else {
      additive.push(op, rhs);
    }
  }

  // Pass 2: evaluate + and -
  let total = additive[0] as number;
  for (let idx = 1; idx < additive.length; idx += 2) {
    const op = additive[idx];
    const rhs = additive[idx + 1] as number;
    total = op === '+' ? total + rhs : total - rhs;
  }

  if (!Number.isFinite(total)) {
    return { ok: false, value: 0, error: 'Overflow' };
  }

  // Clean IEEE 754 floating-point noise (e.g., 0.1 + 0.2 -> 0.3)
  const rounded = Math.round(total * 100) / 100;
  return { ok: true, value: Object.is(rounded, -0) ? 0 : rounded };
}

export function formatCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function hasOperators(expression: string): boolean {
  // Check beyond index 0 so a negative number alone isn't treated as a compound expression
  for (let i = 1; i < expression.length; i++) {
    if (isOperator(expression[i])) return true;
  }
  return false;
}

/**
 * Pure keypad state transition helper for tactile calculator input.
 */
export function applyCalculatorKey(current: string, key: string): string {
  if (key === 'C') return '';

  if (key === 'BACKSPACE') {
    if (current.length <= 1) return '';
    return current.slice(0, -1);
  }

  if (key === '=') {
    const res = evaluateExpression(current);
    if (!res.ok) return current;
    return res.value === 0 ? '' : formatCalcNumber(res.value);
  }

  if (isOperator(key)) {
    if (!current) {
      return '';
    }
    const last = current[current.length - 1];
    if (isOperator(last)) {
      return current.slice(0, -1) + key;
    }
    if (last === '.') {
      return current.slice(0, -1) + key;
    }
    return current + key;
  }

  if (key === '.') {
    // Only inspect the current numeric segment since the last operator
    let segment = '';
    for (let i = current.length - 1; i >= 0; i--) {
      if (isOperator(current[i])) break;
      segment = current[i] + segment;
    }
    if (segment.includes('.')) return current;
    return segment === '' ? current + '0.' : current + '.';
  }

  if (/^[0-9]$/.test(key)) {
    // Limit current numeric segment length to prevent overflow
    let segment = '';
    for (let i = current.length - 1; i >= 0; i--) {
      if (isOperator(current[i])) break;
      segment = current[i] + segment;
    }
    if (segment === '0' && key === '0') return current;
    if (segment === '0' && key !== '0') {
      return current.slice(0, -1) + key;
    }
    if (segment.includes('.') && segment.split('.')[1].length >= 2) {
      return current;
    }
    if (segment.replace('.', '').length >= 9) {
      return current;
    }
    return current + key;
  }

  return current;
}
