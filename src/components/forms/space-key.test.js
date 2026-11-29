import test from 'node:test';
import assert from 'node:assert/strict';
import {spaceKeyHandler} from './space-key.js';

function ev(key, extra = {}) {
  const e = {key, repeat: false, prevented: false, preventDefault() { this.prevented = true; }, ...extra};
  return e;
}

test('Space activates once and prevents page scroll', () => {
  let n = 0;
  const e = ev(' ');
  spaceKeyHandler(() => n++)(e);
  assert.equal(n, 1);
  assert.equal(e.prevented, true);
});

test('Enter is not handled here (Pressable already activates on Enter, so handling it would double-fire)', () => {
  let n = 0;
  const e = ev('Enter');
  spaceKeyHandler(() => n++)(e);
  assert.equal(n, 0);
  assert.equal(e.prevented, false);
});

test('held Space (auto-repeat) does not toggle again', () => {
  let n = 0;
  spaceKeyHandler(() => n++)(ev(' ', {repeat: true}));
  assert.equal(n, 0);
});

test('other keys and a missing event are ignored', () => {
  let n = 0;
  const h = spaceKeyHandler(() => n++);
  h(ev('a')); h(ev('Tab')); h(undefined);
  assert.equal(n, 0);
});
