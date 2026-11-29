const test = require('node:test');
const assert = require('node:assert');
const {shouldGoBack} = require('./keys');

const el = (tag, extra = {}) => ({
  tagName: tag, isContentEditable: false,
  getAttribute: (n) => (extra.attrs || {})[n] ?? null,
  closest: (sel) => (extra.inside && sel.split(',').some((s) => extra.inside === s.trim()) ? {} : null),
  ...extra,
});
const key = (k, target, extra = {}) => ({key: k, altKey: false, defaultPrevented: false, target, ...extra});

test('Escape on a plain element goes back; Alt+ArrowLeft too', () => {
  assert.strictEqual(shouldGoBack(key('Escape', el('DIV'))), true);
  assert.strictEqual(shouldGoBack(key('ArrowLeft', el('DIV'), {altKey: true})), true);
});
test('other keys never go back', () => {
  assert.strictEqual(shouldGoBack(key('a', el('DIV'))), false);
  assert.strictEqual(shouldGoBack(key('ArrowLeft', el('DIV'))), false);
});
test('keys from input, textarea, select and contenteditable do not go back', () => {
  for (const t of [el('INPUT'), el('TEXTAREA'), el('SELECT'), el('DIV', {isContentEditable: true})]) {
    assert.strictEqual(shouldGoBack(key('Escape', t)), false);
    assert.strictEqual(shouldGoBack(key('ArrowLeft', t, {altKey: true})), false);
  }
});
test('combobox, textbox and searchbox roles do not go back', () => {
  for (const role of ['combobox', 'textbox', 'searchbox', 'spinbutton']) {
    assert.strictEqual(shouldGoBack(key('Escape', el('DIV', {attrs: {role}}))), false, role);
  }
});
test('a key from inside an open dialog, menu or listbox does not go back', () => {
  for (const sel of ['[role="dialog"]', '[role="alertdialog"]', '[role="menu"]', '[role="listbox"]', '[aria-modal="true"]']) {
    assert.strictEqual(shouldGoBack(key('Escape', el('DIV', {inside: sel}))), false, sel);
  }
});
test('an event another widget already handled does not go back', () => {
  assert.strictEqual(shouldGoBack(key('Escape', el('DIV'), {defaultPrevented: true})), false);
});
test('a missing target or event is safe', () => {
  assert.strictEqual(shouldGoBack(key('Escape', undefined)), true);
  assert.strictEqual(shouldGoBack(undefined), false);
});
