import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  formatPriceMovement,
  formatVolume,
  validateTickerInput,
} from './formatters.ts';

test('validateTickerInput normalizes valid tickers and rejects invalid ones', () => {
  assert.deepEqual(validateTickerInput(' nvda '), { ok: true, ticker: 'NVDA' });
  assert.equal(validateTickerInput('').ok, false);
  assert.equal(validateTickerInput('AAPL!').ok, false);
});

test('formatCurrency formats USD and handles null', () => {
  assert.equal(formatCurrency(339.51, 'USD'), '$339.51');
  assert.equal(formatCurrency(null, 'USD'), '—');
});

test('formatPriceMovement handles positive, negative, and flat moves', () => {
  const up = formatPriceMovement(5.5, 2.5, 'USD');
  assert.equal(up.direction, 'up');
  assert.equal(up.directionLabel, 'Up');
  assert.equal(up.changeText, '+$5.50');
  assert.equal(up.percentText, '+2.50%');

  const down = formatPriceMovement(-1.92, -0.562, 'USD');
  assert.equal(down.direction, 'down');
  assert.equal(down.directionLabel, 'Down');
  assert.equal(down.changeText, '-$1.92');
  assert.equal(down.percentText, '-0.56%');

  const flat = formatPriceMovement(0, 0, 'USD');
  assert.equal(flat.direction, 'flat');
  assert.equal(flat.directionLabel, 'Unchanged');
});

test('formatVolume compacts millions and billions cleanly', () => {
  assert.equal(formatVolume(42_500_000), '42.50M');
  assert.equal(formatVolume(1_250_000_000), '1.25B');
  assert.equal(formatVolume(null), '—');
});
