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

const {blockSizes} = require('./size-class');

test('time grid block sizes at the default text size: 48dp minimum, 24dp title line', () => {
  assert.deepStrictEqual(blockSizes(20, 16, 48, 1), {linePx: 24, tallPx: 48, shortBelow: 36, twoLinesFrom: 64});
});

test('the minimum grows with the text, so a title line and the time are not clipped', () => {
  for (const scale of [1.5, 2]) {
    const s = blockSizes(20, 16, 48, scale);
    assert.strictEqual(s.tallPx, 48 * scale);
    assert.ok(s.tallPx >= (20 + 16) * scale + 4, `title and time fit at ${scale}`);
    /* a crowded column keeps one title line, drawn as a row: it must count as short */
    assert.strictEqual(s.linePx, 20 * scale + 4);
    assert.ok(s.linePx < s.shortBelow, `the title-line block is short at ${scale}`);
    assert.strictEqual(s.twoLinesFrom, (2 * 20 + 16) * scale + 8);
  }
});

test('smaller text never takes the block under the touch target, and the old 24dp minimum still scales', () => {
  assert.strictEqual(blockSizes(20, 16, 48, 0.85).tallPx, 48);
  assert.strictEqual(blockSizes(20, 16, 24, 1).tallPx, 24);
  assert.strictEqual(blockSizes(20, 16, 24, 2).tallPx, 48);
});
