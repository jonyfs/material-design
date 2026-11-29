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

test('chevronNames: previous/next chevrons swap under RTL', () => {
  const {chevronNames} = require('./size-class');
  assert.deepStrictEqual(chevronNames(false), {prev: 'chevron_left', next: 'chevron_right'});
  assert.deepStrictEqual(chevronNames(true), {prev: 'chevron_right', next: 'chevron_left'});
});

test('arrowStep: horizontal arrow keys move one step, mirrored under RTL', () => {
  const {arrowStep} = require('./size-class');
  assert.strictEqual(arrowStep('ArrowRight', false), 1);
  assert.strictEqual(arrowStep('ArrowLeft', false), -1);
  assert.strictEqual(arrowStep('ArrowRight', true), -1);
  assert.strictEqual(arrowStep('ArrowLeft', true), 1);
  assert.strictEqual(arrowStep('ArrowUp', true), 0);
});

test('swipe and chevron agree: dragging away from the next chevron goes to the next period', () => {
  const {chevronNames, swipeDirection} = require('./size-class');
  for (const rtl of [false, true]) {
    const nextPointsRight = chevronNames(rtl).next === 'chevron_right';
    const drag = nextPointsRight ? -80 : 80;
    assert.strictEqual(swipeDirection(drag, 0, rtl), 1);
  }
});
