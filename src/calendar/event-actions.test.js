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

const {foldGroups} = require('./event-actions.js');
const folded = [
  {key: 'a', heading: 'Booking 1, 9:00', actions: [{name: 'move', label: 'Reschedule'}, {name: 'off', label: 'Cancel', disabled: true}]},
  {key: 'b', heading: 'Booking 2, 9:00', actions: []},
  {key: 'c', heading: 'Booking 3, 9:00', actions: [{name: 'move', label: 'Reschedule'}]},
];

test('folded events become one labelled group each, and one without actions none', () => {
  assert.deepEqual(foldGroups(folded, false), [
    {key: 'a', label: 'Booking 1, 9:00', items: [{key: 'move', label: 'Reschedule', disabled: false}, {key: 'off', label: 'Cancel', disabled: true}]},
    {key: 'c', label: 'Booking 3, 9:00', items: [{key: 'move', label: 'Reschedule', disabled: false}]},
  ]);
  assert.deepEqual(foldGroups([folded[1]], false), []);
});

test('on a device, where a group name is not said, each item names its event', () => {
  assert.equal(foldGroups(folded, true)[1].items[0].label, 'Reschedule, Booking 3, 9:00');
});

test('a wider menu still stays inside the calendar', () => {
  const box = {width: 400, height: 600};
  assert.equal(menuPosition({left: 390, top: 0, width: 10, height: 10}, box, 2, false, 240).left, 152);
});

test('a measured menu height places it: wrapped labels are taller than 48dp rows', () => {
  const box = {width: 320, height: 500};
  const at = {left: 20, top: 300, width: 100, height: 40};
  assert.equal(menuPosition(at, box, 2, false).top, 340, 'two 48dp rows fit below');
  assert.equal(menuPosition(at, box, 2, false, 200, 200).top, 100, '200dp of menu does not: above');
  /* past the estimate's cap too: the surface adds its padding around a 320dp scroller */
  const low = {left: 20, top: 400, width: 100, height: 40};
  assert.equal(menuPosition(low, box, 9, false).top, 80);
  assert.equal(menuPosition(low, box, 9, false, 200, 336).top, 64);
});
