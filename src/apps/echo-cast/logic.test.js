const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic');

test('formatTime: m:ss and h:mm:ss', () => {
  assert.strictEqual(L.formatTime(0), '0:00');
  assert.strictEqual(L.formatTime(65), '1:05');
  assert.strictEqual(L.formatTime(3725), '1:02:05');
  assert.strictEqual(L.formatTime(-4), '0:00');
});

test('skip clamps between 0 and duration', () => {
  assert.strictEqual(L.skip(10, -15, 100), 0);
  assert.strictEqual(L.skip(90, 30, 100), 100);
  assert.strictEqual(L.skip(50, 15, 100), 65);
});

test('tick advances by speed and reports the end', () => {
  assert.deepStrictEqual(L.tick(10, 100, 1.5), {position: 11.5, ended: false});
  assert.deepStrictEqual(L.tick(99.5, 100, 1), {position: 100, ended: true});
});

test('nextInQueue returns the item after the current one, or the head', () => {
  assert.strictEqual(L.nextInQueue(['a', 'b', 'c'], 'a'), 'b');
  assert.strictEqual(L.nextInQueue(['a', 'b', 'c'], 'c'), null);
  assert.strictEqual(L.nextInQueue(['a', 'b'], 'zzz'), 'a');
  assert.strictEqual(L.nextInQueue([], 'a'), null);
});

test('toggleIn adds then removes without mutating', () => {
  const a = ['x'];
  const b = L.toggleIn(a, 'y');
  assert.deepStrictEqual(b, ['x', 'y']);
  assert.deepStrictEqual(L.toggleIn(b, 'x'), ['y']);
  assert.deepStrictEqual(a, ['x']);
});

test('filterEpisodes: text in title or show, topics', () => {
  const eps = [
    {id: 1, title: 'Cold starts', show: 'Signal Path', topic: 'Tech'},
    {id: 2, title: 'Salt and fat', show: 'Table Talk', topic: 'Food'},
    {id: 3, title: 'Tiny habits', show: 'Signal Path', topic: 'Life'},
  ];
  assert.deepStrictEqual(L.filterEpisodes(eps, {query: 'signal'}).map((e) => e.id), [1, 3]);
  assert.deepStrictEqual(L.filterEpisodes(eps, {topics: ['Food', 'Life']}).map((e) => e.id), [2, 3]);
  assert.deepStrictEqual(L.filterEpisodes(eps, {query: 'tiny', topics: ['Tech']}).map((e) => e.id), []);
  assert.strictEqual(L.filterEpisodes(eps, {}).length, 3);
});

test('stepDownloads moves queued to downloading to done in 25 point steps', () => {
  let d = {e1: {status: 'queued', progress: 0}};
  d = L.stepDownloads(d);
  assert.deepStrictEqual(d.e1, {status: 'downloading', progress: 25});
  d = L.stepDownloads(L.stepDownloads(L.stepDownloads(d)));
  assert.deepStrictEqual(d.e1, {status: 'done', progress: 100});
  assert.strictEqual(L.stepDownloads(d).e1.status, 'done');
});

test('storageUsed sums only finished downloads', () => {
  const d = {a: {status: 'done', progress: 100}, b: {status: 'downloading', progress: 50}};
  assert.strictEqual(L.storageUsed(d, {a: 40, b: 60}), 40);
});
