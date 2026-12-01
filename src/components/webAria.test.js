import test from 'node:test';
import assert from 'node:assert/strict';
import {webAria} from './webAria.ts';

test('maps each state to its aria attribute', () => {
  assert.deepEqual(webAria({selected: true}), {'aria-selected': true});
  assert.deepEqual(webAria({selected: false}), {'aria-selected': false});
  assert.deepEqual(webAria({checked: 'mixed'}), {'aria-checked': 'mixed'});
  assert.deepEqual(webAria({expanded: false, haspopup: 'menu'}), {'aria-expanded': false, 'aria-haspopup': 'menu'});
  assert.deepEqual(webAria({disabled: true, busy: true}), {'aria-disabled': true, 'aria-busy': true});
  assert.deepEqual(webAria({pressed: true, current: 'page'}), {'aria-pressed': true, 'aria-current': 'page'});
});
test('undefined states are omitted, so nothing is announced that was not asked for', () => {
  assert.deepEqual(webAria({}), {});
  assert.deepEqual(webAria({selected: undefined, disabled: undefined}), {});
});
test('aria-current is dropped when false', () => {
  assert.deepEqual(webAria({current: false}), {});
  assert.deepEqual(webAria({current: true}), {'aria-current': true});
});
test('disabled false is kept only when asked, as an explicit false', () => {
  assert.deepEqual(webAria({disabled: false}), {'aria-disabled': false});
});
