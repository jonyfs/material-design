const test = require('node:test');
const assert = require('node:assert/strict');
const {streak, goalPct, kcal, weekTotals, clampRange} = require('./logic');

test('streak counts consecutive active days ending today', () => {
  assert.equal(streak([0, -1, -2, -4]), 3);
});
test('streak survives a quiet today when yesterday is active, and is zero after a gap', () => {
  assert.equal(streak([-1, -2]), 2);
  assert.equal(streak([-3]), 0);
  assert.equal(streak([]), 0);
});
test('streak ignores duplicates', () => {
  assert.equal(streak([0, 0, -1]), 2);
});
test('goalPct rounds and caps at 100', () => {
  assert.equal(goalPct(5000, 10000), 50);
  assert.equal(goalPct(12000, 10000), 100);
  assert.equal(goalPct(1, 0), 0);
});
test('kcal scales with minutes and intensity', () => {
  assert.equal(kcal(30, 1), 150);
  assert.equal(kcal(30, 2), 300);
  assert.equal(kcal(0, 3), 0);
});
test('weekTotals sums minutes per workout type', () => {
  assert.deepEqual(weekTotals([{type: 'Run', minutes: 30}, {type: 'Run', minutes: 20}, {type: 'Yoga', minutes: 40}]), {Run: 50, Yoga: 40});
});
test('clampRange keeps ordered values inside bounds with a minimum gap', () => {
  assert.deepEqual(clampRange([40, 20], 0, 120, 10), [20, 40]);
  assert.deepEqual(clampRange([-5, 200], 0, 120, 10), [0, 120]);
  assert.deepEqual(clampRange([50, 52], 0, 120, 10), [50, 60]);
});

test('clampRange never returns a low end below min when the span is narrower than the gap', () => {
  assert.deepEqual(clampRange([0, 5], 0, 5, 10), [0, 5]);
});
