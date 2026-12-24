'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {mergeActions, consumerName, isMenuKey, menuPosition} = require('./event-actions.js');
const own = [{name: 'activate'}, {name: 'delete', label: 'Delete'}];

test('consumer actions are added after the built-in ones, without replacing them', () => {
  const out = mergeActions(own, [{name: 'delete', label: 'Archive'}, {name: 'activate', label: 'Call'}]);
  assert.deepEqual(out.slice(0, 2), own);
  assert.equal(out.length, 4);
  assert.equal(new Set(out.map((a) => a.name)).size, 4, 'a consumer name never collides with a built-in one');
});

test('a disabled action is left out of the native list, which cannot express it', () => {
  const out = mergeActions(own, [{name: 'a', label: 'A', disabled: true}, {name: 'b', label: 'B'}]);
  assert.deepEqual(out.slice(2).map((a) => a.label), ['B']);
});

test('with no consumer actions the list is the built-in one', () => {
  assert.equal(mergeActions(own, []), own);
});

test('only a consumer action resolves to a consumer name, and not when it is disabled', () => {
  const actions = [{name: 'delete', label: 'Archive'}, {name: 'off', label: 'Off', disabled: true}];
  const [, , merged] = mergeActions(own, actions);
  assert.equal(consumerName(merged.name, actions), 'delete');
  assert.equal(consumerName('delete', actions), null);
  assert.equal(consumerName(merged.name.replace('delete', 'off'), actions), null);
  assert.equal(consumerName(merged.name.replace('delete', 'gone'), actions), null);
});

test('the context menu keys are ContextMenu and Shift+F10, never Enter or Space', () => {
  assert.ok(isMenuKey({key: 'ContextMenu'}));
  assert.ok(isMenuKey({key: 'F10', shiftKey: true}));
  assert.ok(!isMenuKey({key: 'F10'}));
  assert.ok(!isMenuKey({key: 'Enter'}));
  assert.ok(!isMenuKey({key: ' '}));
});

test('the menu sits under the event, above it when there is no room, and inside the calendar', () => {
  const box = {width: 400, height: 500};
  assert.deepEqual(menuPosition({left: 20, top: 100, width: 100, height: 40}, box, 2, false), {left: 20, top: 140});
  assert.deepEqual(menuPosition({left: 20, top: 450, width: 100, height: 40}, box, 2, false), {left: 20, top: 338});
  assert.deepEqual(menuPosition({left: 350, top: 10, width: 40, height: 20}, box, 2, false), {left: 192, top: 30});
  /* right to left: the menu lines up with the event's right edge */
  assert.deepEqual(menuPosition({left: 250, top: 10, width: 100, height: 20}, box, 2, true), {left: 150, top: 30});
  /* taller than both sides: pinned inside */
  assert.deepEqual(menuPosition({left: 0, top: 200, width: 100, height: 40}, {width: 400, height: 320}, 6, false), {left: 8, top: 8});
});
