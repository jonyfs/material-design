import test from 'node:test';
import assert from 'node:assert';
import {sizeClass, swipeDirection, chevronNames, arrowStep, blockSizes, scaledHourHeight, slotMinutesFor, gapCut, moreFitsUnder} from './size-class.js';
import {layoutDay} from './calendar-core.js';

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
  assert.deepStrictEqual(chevronNames(false), {prev: 'chevron_left', next: 'chevron_right'});
  assert.deepStrictEqual(chevronNames(true), {prev: 'chevron_right', next: 'chevron_left'});
});

test('arrowStep: horizontal arrow keys move one step, mirrored under RTL', () => {
  assert.strictEqual(arrowStep('ArrowRight', false), 1);
  assert.strictEqual(arrowStep('ArrowLeft', false), -1);
  assert.strictEqual(arrowStep('ArrowRight', true), -1);
  assert.strictEqual(arrowStep('ArrowLeft', true), 1);
  assert.strictEqual(arrowStep('ArrowUp', true), 0);
});

test('swipe and chevron agree: dragging away from the next chevron goes to the next period', () => {
  for (const rtl of [false, true]) {
    const nextPointsRight = chevronNames(rtl).next === 'chevron_right';
    const drag = nextPointsRight ? -80 : 80;
    assert.strictEqual(swipeDirection(drag, 0, rtl), 1);
  }
});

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

const run = (count, minutes) => Array.from({length: count}, (_, i) => ({key: String(i), startMs: (540 + i * minutes) * 60000, endMs: (540 + (i + 1) * minutes) * 60000}));
/* columns the time grid needs for back-to-back events whose blocks are at least `px` tall */
const columns = (events, px, hourHeight) => Math.max(...layoutDay(events, 0, 86400000, slotMinutesFor(px, hourHeight), true).map((b) => b.cols));
const scales = [0.85, 1, 1.15, 1.3, ...Array.from({length: 231}, (_, i) => 1 + i / 100)];

test('large text grows the hour, so back-to-back events take no more columns than at the default size', () => {
  for (const hh of [24, 48, 64]) for (const scale of scales) {
    const s = blockSizes(20, 16, 48, scale);
    const base = blockSizes(20, 16, 48, 1);
    const h = scaledHourHeight(hh, scale);
    for (const [count, minutes] of [[6, 30], [6, 60]]) for (const px of ['tallPx', 'linePx']) {
      assert.ok(columns(run(count, minutes), s[px], h) <= columns(run(count, minutes), base[px], hh), `${px} ${minutes}min ${hh} x${scale}`);
    }
  }
});

test('short back-to-back events stay stacked at large text, each as tall as its title line', () => {
  for (const scale of [1.5, 2, 3]) {
    const {linePx} = blockSizes(20, 16, 48, scale);
    const h = scaledHourHeight(48, scale);
    assert.strictEqual(columns(run(6, 30), linePx, h), 1);
    assert.ok(h / 2 >= linePx, `a half hour holds the title line at ${scale}`);
  }
});

test('the hour height does not shrink with smaller text, and is unchanged at the default size', () => {
  assert.strictEqual(scaledHourHeight(48, 1), 48);
  assert.strictEqual(scaledHourHeight(48, 0.85), 48);
  assert.strictEqual(scaledHourHeight(48, 2), 96);
  assert.strictEqual(slotMinutesFor(48, 48), 60);
  assert.strictEqual(slotMinutesFor(24, 48), 30);
});

test('a block that fills its slot is painted 2dp short of it, so the next one does not touch it', () => {
  assert.strictEqual(gapCut(48, 48), 2); // one hour at 48dp per hour, drawn at the 48dp minimum
  assert.strictEqual(gapCut(96, 94), 0); // the usual gap is already there
  assert.strictEqual(gapCut(48, 47), 1);
  assert.strictEqual(gapCut(30, 48), 2);
});

test('a "+N" line fits under a month day description only when it clears it, 2dp above the bottom of the cell', () => {
  /* head 28 + a 16dp description; the line spans cellH-18 to cellH-2 */
  assert.equal(moreFitsUnder(44, 16, 61), false);
  assert.equal(moreFitsUnder(44, 16, 62), true);
});
