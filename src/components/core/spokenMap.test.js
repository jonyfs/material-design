import test from 'node:test';
import assert from 'node:assert/strict';
import {spokenProps, VISUALLY_HIDDEN_STYLE} from './spokenMap.js';

test('web: shown text is aria-hidden and the spoken text goes in a hidden node', () => {
  const p = spokenProps('one oh five PM', 'web');
  assert.deepEqual(p.container, {});
  assert.deepEqual(p.shown, {'aria-hidden': true});
  assert.equal(p.hiddenText, 'one oh five PM');
});
test('native: one accessible container labelled with the spoken text, shown text hidden', () => {
  for (const os of ['ios', 'android']) {
    const p = spokenProps('one oh five PM', os);
    assert.deepEqual(p.container, {accessible: true, accessibilityLabel: 'one oh five PM'});
    assert.equal(p.shown.accessibilityElementsHidden, true);
    assert.equal(p.shown.importantForAccessibility, 'no-hide-descendants');
    assert.equal(p.hiddenText, null);
  }
});
test('no spoken text leaves the shown text exposed as is', () => {
  for (const s of [undefined, '']) {
    for (const os of ['web', 'ios']) {
      assert.deepEqual(spokenProps(s, os), {container: {}, shown: {}, hiddenText: null});
    }
  }
});
test('the hidden box takes no room', () => {
  assert.equal(VISUALLY_HIDDEN_STYLE.width, 1);
  assert.equal(VISUALLY_HIDDEN_STYLE.height, 1);
  assert.equal(VISUALLY_HIDDEN_STYLE.position, 'absolute');
  assert.equal(VISUALLY_HIDDEN_STYLE.overflow, 'hidden');
});
