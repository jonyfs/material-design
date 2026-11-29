// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSeed, warnOnce, resetWarnings} from './seed.js';

test('normalizeSeed accepts #rgb, #rrggbb, with or without #, any case, whitespace', () => {
  assert.equal(normalizeSeed('#6750A4'), '#6750a4');
  assert.equal(normalizeSeed('6750a4'), '#6750a4');
  assert.equal(normalizeSeed('  #6750a4 '), '#6750a4');
  assert.equal(normalizeSeed('#abc'), '#aabbcc');
  assert.equal(normalizeSeed('F80'), '#ff8800');
});

test('normalizeSeed drops alpha from 8-digit and 4-digit hex (documented choice)', () => {
  assert.equal(normalizeSeed('#6750a4cc'), '#6750a4');
  assert.equal(normalizeSeed('#abcd'), '#aabbcc');
});

test('normalizeSeed rejects everything that is not a hex colour', () => {
  for (const bad of ['red', '', ' ', '#', '#12', '#12345', '#1234567', '#gggggg', 'rgb(1,2,3)', null, undefined, 123, 0x6750a4, {}, [], true]) {
    assert.equal(normalizeSeed(bad), null, String(bad));
  }
});

test('warnOnce warns once per distinct message and never throws', (t) => {
  resetWarnings();
  const calls = /** @type {string[]} */ ([]);
  t.mock.method(console, 'warn', (/** @type {string} */ m) => calls.push(m));
  warnOnce('a');
  warnOnce('a');
  warnOnce('b');
  assert.equal(calls.length, 2);
  assert.match(calls[0], /\[theme\] a/);
});
