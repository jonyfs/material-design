import test from 'node:test';
import assert from 'node:assert/strict';
import {activateOnSpace} from './keyboard.js';

const key = (k, extra = {}) => ({key: k, preventDefault() { this.prevented = true; }, ...extra});

test('Space activates once and is consumed so the page does not scroll', () => {
  let n = 0; const e = key(" ");
  activateOnSpace(() => { n++; })(e);
  assert.equal(n, 1); assert.equal(e.prevented, true);
});

test('Enter and other keys are left to the platform so a press never fires twice', () => {
  let n = 0; const h = activateOnSpace(() => { n++; });
  for (const k of ['Enter', 'a', 'ArrowDown', 'Tab']) { const e = key(k); h(e); assert.equal(e.prevented, undefined, k); }
  assert.equal(n, 0);
});

test('a modified Space (Ctrl, Alt, Meta) is not ours', () => {
  let n = 0; const h = activateOnSpace(() => { n++; });
  h(key(" ", {ctrlKey: true})); h(key(" ", {metaKey: true})); h(key(" ", {altKey: true}));
  assert.equal(n, 0);
});
