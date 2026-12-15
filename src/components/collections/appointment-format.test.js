import test from 'node:test';
import assert from 'node:assert/strict';
import {formatTime, formatMoney} from './appointment-format.js';

/* #213: a bad time zone, locale or date must not throw out of the card's render. */
test('an unknown time zone falls back instead of throwing', () => {
  const s = formatTime('pt-BR', 'Mars/Olympus', new Date(2026, 0, 15, 10, 30));
  assert.equal(typeof s, 'string');
  assert.match(s, /10:30/);
});

test('an invalid date renders a dash instead of "Invalid Date" or a throw', () => {
  assert.equal(formatTime('pt-BR', 'America/Sao_Paulo', new Date('not a date')), '—');
});

test('an unknown currency falls back to a plain number', () => {
  assert.equal(formatMoney('pt-BR', 'XXXX', 120), '120');
});

test('valid inputs format as before', () => {
  assert.match(formatTime('en-US', 'UTC', new Date(Date.UTC(2026, 0, 15, 10, 30))), /10:30/);
});
