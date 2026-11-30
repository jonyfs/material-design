import test from 'node:test';
import assert from 'node:assert/strict';
import {snackbarReducer, emptyQueue, priorityOf} from './snackbarQueue.js';

const run = (...actions) => actions.reduce(snackbarReducer, emptyQueue);
const add = (id, extra = {}) => ({type: 'enqueue', item: {id, message: id, ...extra}});
const ids = (s) => [s.current?.id ?? null, ...s.queue.map((q) => q.id)];

test('priority: explicit number wins, then tone, default is info', () => {
  assert.equal(priorityOf({tone: 'error'}), 3);
  assert.equal(priorityOf({tone: 'success'}), 0);
  assert.equal(priorityOf({tone: 'error', priority: 9}), 9);
  assert.equal(priorityOf({}), 1);
  assert.equal(priorityOf({tone: 'nope'}), 1);
});
test('the first message shows at once and only one is visible', () => {
  const s = run(add('a'), add('b'));
  assert.equal(s.current.id, 'a');
  assert.deepEqual(ids(s), ['a', 'b']);
});
test('equal priority waits in arrival order', () => {
  const s = run(add('a'), add('b'), add('c'));
  assert.deepEqual(ids(s), ['a', 'b', 'c']);
});
test('a higher priority replaces the visible message and the replaced one is dropped', () => {
  const s = run(add('saved', {tone: 'success'}), add('failed', {tone: 'error'}));
  assert.deepEqual(ids(s), ['failed']);
});
test('a lower priority waits behind the visible one', () => {
  const s = run(add('failed', {tone: 'error'}), add('saved', {tone: 'success'}));
  assert.deepEqual(ids(s), ['failed', 'saved']);
});
test('waiting messages are ordered by priority, then arrival', () => {
  const s = run(add('a', {tone: 'error'}), add('s1', {tone: 'success'}), add('w1', {tone: 'warning'}), add('s2', {tone: 'success'}), add('w2', {tone: 'warning'}));
  assert.deepEqual(ids(s), ['a', 'w1', 'w2', 's1', 's2']);
});
test('dismissing the visible one shows the best waiting one, and the queue empties to null', () => {
  let s = run(add('a', {tone: 'error'}), add('b', {tone: 'success'}), add('c', {tone: 'warning'}));
  s = snackbarReducer(s, {type: 'dismiss'});
  assert.deepEqual(ids(s), ['c', 'b']);
  s = snackbarReducer(s, {type: 'dismiss', id: 'c'});
  s = snackbarReducer(s, {type: 'dismiss'});
  assert.deepEqual(ids(s), [null]);
});
test('dismissing a waiting id removes only it; an unknown id changes nothing', () => {
  let s = run(add('a'), add('b'), add('c'));
  s = snackbarReducer(s, {type: 'dismiss', id: 'b'});
  assert.deepEqual(ids(s), ['a', 'c']);
  assert.deepEqual(ids(snackbarReducer(s, {type: 'dismiss', id: 'zzz'})), ['a', 'c']);
  assert.equal(snackbarReducer(emptyQueue, {type: 'dismiss'}), emptyQueue);
});
test('the same id updates in place: visible restarts its timer, waiting keeps its place by priority', () => {
  let s = run(add('a', {message: 'one'}));
  const before = s.shown;
  s = snackbarReducer(s, add('a', {message: 'two'}));
  assert.equal(s.current.message, 'two');
  assert.equal(s.shown, before + 1);
  assert.deepEqual(ids(s), ['a']);
  s = run(add('a'), add('b'), add('c'));
  s = snackbarReducer(s, add('b', {tone: 'warning'}));
  assert.deepEqual(ids(s), ['a', 'b', 'c']);
  assert.equal(s.queue[0].priority, 2);
});
test('shown increments each time a message becomes visible', () => {
  let s = run(add('a'), add('b'));
  assert.equal(s.shown, 1);
  s = snackbarReducer(s, {type: 'dismiss'});
  assert.equal(s.shown, 2);
});
test('dropScope removes a screen\'s messages, visible or waiting, and shows the next', () => {
  let s = run(add('a', {scope: 'book'}), add('b', {scope: 'members'}), add('c', {scope: 'book'}));
  s = snackbarReducer(s, {type: 'dropScope', scope: 'book'});
  assert.deepEqual(ids(s), ['b']);
  assert.equal(snackbarReducer(s, {type: 'dropScope', scope: 'zzz'}), s);
});
test('clear empties everything', () => {
  assert.deepEqual(ids(snackbarReducer(run(add('a'), add('b')), {type: 'clear'})), [null]);
});
