import test from 'node:test';
import assert from 'node:assert/strict';
import {listDetailMode, focusTarget, DEFAULT_LIST_DETAIL_BREAKPOINT} from './listDetailMode.js';

test('compact and medium show one pane at a time', () => {
  assert.equal(listDetailMode(360, false), 'list');
  assert.equal(listDetailMode(360, true), 'detail');
  assert.equal(listDetailMode(700, false), 'list');
  assert.equal(listDetailMode(700, true), 'detail');
});
test('expanded shows both panes, selected or not', () => {
  assert.equal(DEFAULT_LIST_DETAIL_BREAKPOINT, 840);
  assert.equal(listDetailMode(840, false), 'both');
  assert.equal(listDetailMode(1280, true), 'both');
  assert.equal(listDetailMode(839.5, true), 'detail');
});
test('a custom breakpoint moves the switch', () => {
  assert.equal(listDetailMode(700, true, 600), 'both');
  assert.equal(listDetailMode(599, true, 600), 'detail');
});
test('an unknown width is the single-pane layout', () => {
  assert.equal(listDetailMode(undefined, false), 'list');
  assert.equal(listDetailMode(NaN, true), 'detail');
});
test('focus moves to the detail on open and back to the list on close', () => {
  assert.equal(focusTarget(false, true), 'detail');
  assert.equal(focusTarget(true, false), 'list');
  assert.equal(focusTarget(true, true), null);
  assert.equal(focusTarget(false, false), null);
});
