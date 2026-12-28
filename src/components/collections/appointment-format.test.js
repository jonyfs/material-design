import test from 'node:test';
import assert from 'node:assert/strict';
import {formatTime, formatMoney, isCompact} from './appointment-format.js';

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

/* PR #415 W3: the text grows with the system size and the card's width does not. */
test('the card stacks at widths scaled by the text size', () => {
  assert.equal(isCompact(359, false, 1), true);
  assert.equal(isCompact(360, false, 1), false);
  assert.equal(isCompact(360, false, 2), true);
  assert.equal(isCompact(719, false, 2), true);
  assert.equal(isCompact(720, false, 2), false);
});

test('a stacked card returns to the row from further out, by a gap that grows with the text', () => {
  assert.equal(isCompact(383, true, 1), true);
  assert.equal(isCompact(384, true, 1), false);
  assert.equal(isCompact(767, true, 2), true);
  assert.equal(isCompact(768, true, 2), false);
});

test('a text size under 1 or not a number counts as 1', () => {
  for (const scale of [0.85, 0, NaN, undefined]) assert.equal(isCompact(359, false, scale), true, String(scale));
  for (const scale of [0.85, 0, NaN, undefined]) assert.equal(isCompact(360, false, scale), false, String(scale));
});
