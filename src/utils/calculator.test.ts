import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCalculatorKey,
  evaluateExpression,
  formatCalcNumber,
  hasOperators,
} from './calculator';

test('evaluateExpression obeys standard operator precedence', () => {
  const res = evaluateExpression('240 + 185 × 2');
  assert.equal(res.ok, true);
  assert.equal(res.value, 610);
});

test('evaluateExpression handles floating point precision cleanly', () => {
  const res = evaluateExpression('0.1 + 0.2');
  assert.equal(res.ok, true);
  assert.equal(res.value, 0.3);
});

test('evaluateExpression handles division and trailing operators', () => {
  const div = evaluateExpression('100 ÷ 4');
  assert.equal(div.ok, true);
  assert.equal(div.value, 25);

  const trailing = evaluateExpression('250+');
  assert.equal(trailing.ok, true);
  assert.equal(trailing.value, 250);
});

test('evaluateExpression guards against division by zero', () => {
  const res = evaluateExpression('50 ÷ 0');
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Cannot divide by 0');
});

test('applyCalculatorKey handles typing, operator replacement, decimals, and equals', () => {
  let expr = '';
  for (const k of ['2', '4', '0', '+', '1', '8', '5', '×', '2']) {
    expr = applyCalculatorKey(expr, k);
  }
  assert.equal(expr, '240+185×2');
  assert.equal(hasOperators(expr), true);
  assert.equal(applyCalculatorKey(expr, '='), '610');

  // Operator swap
  assert.equal(applyCalculatorKey('12+', '×'), '12×');
  // Prevent duplicate decimals inside the same segment
  assert.equal(applyCalculatorKey('12.5', '.'), '12.5');
  assert.equal(applyCalculatorKey('12.5+3', '.'), '12.5+3.');
  // Backspace and clear
  assert.equal(applyCalculatorKey('123', 'BACKSPACE'), '12');
  assert.equal(applyCalculatorKey('123', 'C'), '');
  // Leading decimal adds zero
  assert.equal(applyCalculatorKey('', '.'), '0.');
  assert.equal(formatCalcNumber(120.5), '120.5');
});
