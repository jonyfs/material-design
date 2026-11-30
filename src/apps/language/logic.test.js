const test = require('node:test');
const assert = require('node:assert/strict');
const {normalize, checkAnswer, xpFor, nextBox, intervalDays, isDue, sortRows} = require('./logic');

test('normalize trims, lowercases and strips punctuation', () => {
  assert.equal(normalize('  The Water! '), 'the water');
});
test('checkAnswer accepts any listed answer after normalizing', () => {
  assert.equal(checkAnswer(' Water. ', ['water', 'the water']), true);
  assert.equal(checkAnswer('fire', ['water']), false);
  assert.equal(checkAnswer('', ['water']), false);
});
test('xpFor gives 10 per correct answer', () => {
  assert.equal(xpFor(2, 4, 0), 20);
});
test('xpFor adds a perfect lesson bonus of 20', () => {
  assert.equal(xpFor(4, 4, 0), 60);
});
test('xpFor adds 5 per day of streak beyond the first, capped at 25', () => {
  assert.equal(xpFor(2, 4, 3), 30);
  assert.equal(xpFor(2, 4, 30), 45);
});
test('nextBox moves up on a correct recall and resets on a miss', () => {
  assert.equal(nextBox(1, true), 2);
  assert.equal(nextBox(5, true), 5);
  assert.equal(nextBox(4, false), 1);
});
test('intervalDays grows with the box', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(intervalDays), [1, 2, 4, 8, 16]);
});
test('isDue is true when the due day is today or earlier', () => {
  assert.equal(isDue({due: 0}), true);
  assert.equal(isDue({due: -2}), true);
  assert.equal(isDue({due: 1}), false);
});
test('sortRows orders by key and direction without mutating', () => {
  const rows = [{n: 'b', xp: 5}, {n: 'a', xp: 9}];
  assert.deepEqual(sortRows(rows, 'xp', 'desc').map((r) => r.n), ['a', 'b']);
  assert.deepEqual(sortRows(rows, 'n', 'asc').map((r) => r.n), ['a', 'b']);
  assert.equal(rows[0].n, 'b');
});

test('intervalDays clamps boxes outside 1 to 5 to the nearest interval', () => {
  assert.equal(intervalDays(0), 1);
  assert.equal(intervalDays(9), 16);
  assert.equal(intervalDays(undefined), 1);
});
