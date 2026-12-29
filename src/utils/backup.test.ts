import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/defaults';
import { createBackupPayload, parseAndValidateBackup } from './backup';

test('backup round-trip serializes and validates correctly', () => {
  const payload = createBackupPayload(
    [
      {
        id: 't1',
        type: 'expense',
        amount: 320.5,
        categoryId: 'food',
        paymentMode: 'UPI',
        note: 'Masala dosa',
        timestamp: new Date(2026, 11, 20).toISOString(),
      },
    ],
    DEFAULT_CATEGORIES,
    { ...DEFAULT_SETTINGS, currency: 'USD', monthlyBudget: 2500 }
  );

  const parsed = parseAndValidateBackup(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data?.transactions.length, 1);
  assert.equal(parsed.data?.transactions[0].amount, 320.5);
  assert.equal(parsed.data?.settings.currency, 'USD');
  assert.equal(parsed.data?.settings.monthlyBudget, 2500);
});

test('parseAndValidateBackup rejects corrupt or invalid payloads', () => {
  assert.equal(parseAndValidateBackup('').ok, false);
  assert.equal(parseAndValidateBackup('not-json').ok, false);
  assert.equal(parseAndValidateBackup('{"foo": 123}').ok, false);
  assert.equal(
    parseAndValidateBackup(
      JSON.stringify({
        transactions: [{ id: 'bad', type: 'expense', amount: -50, timestamp: '2026-01-01T00:00:00Z' }],
      })
    ).ok,
    false
  );
});
