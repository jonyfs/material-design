const test = require('node:test');
const assert = require('node:assert');
const {sizeClass, swipeDirection} = require('./size-class');

test('sizeClass follows Material 3 window size classes', () => {
  assert.strictEqual(sizeClass(320), 'compact');
  assert.strictEqual(sizeClass(599), 'compact');
  assert.strictEqual(sizeClass(600), 'medium');
  assert.strictEqual(sizeClass(839), 'medium');
  assert.strictEqual(sizeClass(840), 'expanded');
  assert.strictEqual(sizeClass(1920), 'expanded');
});

test('swipeDirection: horizontal and long enough only, mirrored in RTL', () => {
  assert.strictEqual(swipeDirection(-80, 5, false), 1);
  assert.strictEqual(swipeDirection(80, 5, false), -1);
  assert.strictEqual(swipeDirection(-80, 5, true), -1);
  assert.strictEqual(swipeDirection(80, 5, true), 1);
  assert.strictEqual(swipeDirection(-30, 0, false), 0);
  assert.strictEqual(swipeDirection(-80, 70, false), 0);
});
