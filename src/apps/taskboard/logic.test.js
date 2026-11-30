const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic');

const t = (id, status, extra = {}) => ({id, title: id, status, points: 3, assignee: 'a', labels: [], epic: 'e1', doneDay: null, ...extra});

test('moveTask moves one column and respects both ends', () => {
  const tasks = [t('T-1', 'todo'), t('T-2', 'done')];
  assert.equal(L.moveTask(tasks, 'T-1', 1).tasks[0].status, 'doing');
  assert.equal(L.moveTask(tasks, 'T-1', -1).error, 'Already in the first column.');
  assert.equal(L.moveTask(tasks, 'T-2', 1).error, 'Already in the last column.');
});

test('moveTask enforces the WIP limit of the doing column', () => {
  const full = [t('a', 'doing'), t('b', 'doing'), t('c', 'doing'), t('d', 'doing'), t('e', 'todo')];
  const r = L.moveTask(full, 'e', 1);
  assert.match(r.error, /limit/i);
  assert.equal(r.tasks.find((x) => x.id === 'e').status, 'todo');
});

test('moveTask to done stamps doneDay, moving out clears it', () => {
  const r = L.moveTask([t('a', 'review')], 'a', 1, 5);
  assert.equal(r.tasks[0].doneDay, 5);
  assert.equal(L.moveTask(r.tasks, 'a', -1, 6).tasks[0].doneDay, null);
});

test('moveTask does not mutate', () => {
  const tasks = [t('a', 'todo')];
  L.moveTask(tasks, 'a', 1);
  assert.equal(tasks[0].status, 'todo');
});

test('reorder swaps neighbours and ignores the ends', () => {
  const ids = ['a', 'b', 'c'];
  assert.deepEqual(L.reorder(ids, 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(L.reorder(ids, 'b', 1), ['a', 'c', 'b']);
  assert.deepEqual(L.reorder(ids, 'a', -1), ids);
  assert.deepEqual(L.reorder(ids, 'c', 1), ids);
});

test('filterTasks by assignee, label, query and hideDone', () => {
  const tasks = [t('A', 'todo', {assignee: 'x', labels: ['bug'], title: 'Fix login'}), t('B', 'done', {assignee: 'y', labels: ['ux'], title: 'Polish'})];
  assert.equal(L.filterTasks(tasks, {assignee: 'x'}).length, 1);
  assert.equal(L.filterTasks(tasks, {labels: ['ux']}).length, 1);
  assert.equal(L.filterTasks(tasks, {query: 'LOGIN'}).length, 1);
  assert.equal(L.filterTasks(tasks, {hideDone: true}).length, 1);
  assert.equal(L.filterTasks(tasks, {}).length, 2);
});

test('burndown: ideal falls linearly, actual follows done points', () => {
  const tasks = [t('a', 'done', {points: 5, doneDay: 1}), t('b', 'done', {points: 3, doneDay: 3}), t('c', 'todo', {points: 2})];
  const b = L.burndown(tasks, 4);
  assert.equal(b.ideal.length, 5);
  assert.equal(b.ideal[0], 10);
  assert.equal(b.ideal[4], 0);
  assert.deepEqual(b.actual, [10, 5, 5, 2, 2]);
});

test('epicProgress counts done points', () => {
  const tasks = [t('a', 'done', {points: 3}), t('b', 'todo', {points: 1}), t('c', 'todo', {epic: 'e2'})];
  assert.deepEqual(L.epicProgress(tasks, 'e1'), {done: 3, total: 4, pct: 0.75});
  assert.deepEqual(L.epicProgress(tasks, 'none'), {done: 0, total: 0, pct: 0});
});

test('validateTask: title, points range, assignee', () => {
  assert.deepEqual(L.validateTask({title: ' ', points: 3, assignee: 'a'}), ['Give the task a title.']);
  assert.deepEqual(L.validateTask({title: 'x', points: 0, assignee: 'a'}), ['Points must be between 1 and 13.']);
  assert.deepEqual(L.validateTask({title: 'x', points: 3, assignee: ''}), ['Choose an assignee.']);
  assert.deepEqual(L.validateTask({title: 'x', points: 3, assignee: 'a'}), []);
});

test('nextId continues after the highest id', () => {
  assert.equal(L.nextId([t('T-4', 'todo'), t('T-9', 'todo')]), 'T-10');
  assert.equal(L.nextId([]), 'T-1');
});

test('seed tasks are fictional, deterministic and spread over all columns', () => {
  const a = L.seedTasks();
  assert.deepEqual(a, L.seedTasks());
  assert.ok(a.length >= 16);
  for (const c of L.COLUMNS) assert.ok(a.some((x) => x.status === c.id), c.id);
  assert.ok(a.filter((x) => x.status === 'doing').length <= L.WIP_LIMIT);
});

test('reorderVisible swaps with the visible neighbour, not the neighbour in the full list', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.deepEqual(L.reorderVisible(ids, ['a', 'c'], 'c', -1), ['c', 'b', 'a', 'd']);
  assert.deepEqual(L.reorderVisible(ids, ['a', 'c'], 'a', -1), ids);
  assert.deepEqual(L.reorderVisible(ids, ['a', 'c', 'd'], 'c', 1), ['a', 'b', 'd', 'c']);
  assert.deepEqual(L.reorderVisible(ids, ['a'], 'zz', 1), ids);
});

test('undoMove restores only the moved task, and only while it is still where the move left it', () => {
  const tasks = [t('a', 'review'), t('b', 'todo')];
  const moved = L.moveTask(tasks, 'a', 1, 5).tasks;
  const last = {id: 'a', from: 'review', to: 'done', prevDone: null};
  const withB = L.moveTask(moved, 'b', 1, 5).tasks;
  const back = L.undoMove(withB, last);
  assert.equal(back.tasks.find((x) => x.id === 'a').status, 'review');
  assert.equal(back.tasks.find((x) => x.id === 'a').doneDay, null);
  assert.equal(back.tasks.find((x) => x.id === 'b').status, 'doing');
  const moved2 = L.moveTask(moved, 'a', -1, 6).tasks;
  assert.match(L.undoMove(moved2, last).error, /moved again/);
  assert.equal(L.undoMove([...withB, t('new', 'todo')], last).tasks.length, 3);
});

test('undoMove respects the WIP limit', () => {
  const full = [t('a', 'doing'), t('b', 'doing'), t('c', 'doing'), t('d', 'doing'), t('e', 'review')];
  const last = {id: 'e', from: 'doing', to: 'review', prevDone: null};
  assert.match(L.undoMove(full, last).error, /limit/i);
});

test('burndown with zero days does not divide by zero', () => {
  const b = L.burndown([t('a', 'todo', {points: 4})], 0);
  assert.deepEqual(b.ideal, [4]);
  assert.deepEqual(b.actual, [4]);
});

test('shiftMilestone clamps to the weeks of the quarter', () => {
  const ms = [{id: 'm', week: 0}, {id: 'n', week: 13}];
  assert.equal(L.shiftMilestone(ms, 'm', -1).find((x) => x.id === 'm').week, 0);
  assert.equal(L.shiftMilestone(ms, 'n', 1).find((x) => x.id === 'n').week, 13);
  assert.equal(L.shiftMilestone(ms, 'm', 1).find((x) => x.id === 'm').week, 1);
});

test('visibleWeeks: the first view shows weeks 1 to 5', () => {
  assert.equal(L.visibleWeeks('month'), 5);
  assert.equal(L.visibleWeeks('quarter'), 14);
});
