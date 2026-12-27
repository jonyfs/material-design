/* Web text has a font scale of 1, so no story reaches a larger one: the wiring is checked from the source. The sizes
   themselves are tested in src/calendar/size-class.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = readFileSync(new URL('./Calendar.tsx', import.meta.url), 'utf8');
const between = (from, to) => src.slice(src.indexOf(from), src.indexOf(to));
const eventBlock = between('function EventBlock(', 'function TimeGrid(');
const timeGrid = src.slice(src.indexOf('function TimeGrid('));

test('an event block does not subscribe to the window: the time grid passes what depends on the font scale', () => {
  assert.doesNotMatch(eventBlock, /useWindowDimensions/);
});

test('the time grid sizes its blocks from the font scale', () => {
  assert.match(timeGrid, /blockSizes\([^;]*minEventHeight, fontScale\)/);
  assert.match(timeGrid, /short=\{h < shortBelow\}/);
  assert.match(timeGrid, /twoLines=\{h >= twoLinesFrom\}/);
});
