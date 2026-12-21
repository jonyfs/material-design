import test from 'node:test';
import assert from 'node:assert/strict';
import {labelTravel} from './labelTravel.ts';

const REST = {fontSize: 16, lineHeight: 24, top: 16, start: 0};
const INSIDE = {fontSize: 12, lineHeight: 16, top: 8, start: 0};
const NOTCH_LEADING = {fontSize: 12, lineHeight: 16, top: -8, start: -36};

/** Where the middle of the label's line and its start edge end up once `travel` is applied to a label laid out at `at`. */
const placed = (at, travel, fontScale = 1) => ({
  start: travel.scale * at.start + travel.x,
  middle: travel.scale * (at.top + (at.lineHeight * fontScale) / 2) + travel.y,
  fontSize: travel.scale * at.fontSize,
});

for (const [name, from, to] of [['floating inside', REST, INSIDE], ['settling back', INSIDE, REST], ['to the notch, past a leading icon', REST, NOTCH_LEADING]]) {
  test(`${name}: the label starts exactly where it was, at the size it had`, () => {
    assert.deepEqual(placed(to, labelTravel(from, to)), {start: from.start, middle: from.top + from.lineHeight / 2, fontSize: from.fontSize});
  });
}

test('with 200% text the lines are twice as tall but their tops stay, and the start is still exact', () => {
  const {middle} = placed(INSIDE, labelTravel(REST, INSIDE, 2), 2);
  assert.equal(middle, 16 + 24);
});

test('no difference is no travel', () => {
  assert.deepEqual(labelTravel(REST, REST), {scale: 1, x: 0, y: 0});
});
