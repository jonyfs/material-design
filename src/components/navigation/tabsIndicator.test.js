import test from 'node:test';
import assert from 'node:assert/strict';
import {indicatorPosition, inferRtl} from './tabsLayout.ts';

// A 300dp bar of three 100dp tabs. onLayout x is measured from the PHYSICAL left edge in both directions.
// In LTR the first tab sits at x=0; in RTL the first tab sits at the right edge, so x=200.
test('LTR primary: a 32dp pill centred on the tab, offset from the left (start) edge', () => {
  assert.deepEqual(indicatorPosition({x: 100, width: 100, barWidth: 300, variant: 'primary', rtl: false}), {start: 134, width: 32});
});

test('LTR secondary: the underline spans the tab', () => {
  assert.deepEqual(indicatorPosition({x: 100, width: 100, barWidth: 300, variant: 'secondary', rtl: false}), {start: 100, width: 100});
});

test('RTL secondary: start is measured from the right edge, so the underline stays under the tab', () => {
  // The first tab is physically at x=200..300; its start offset from the right edge is 0.
  assert.deepEqual(indicatorPosition({x: 200, width: 100, barWidth: 300, variant: 'secondary', rtl: true}), {start: 0, width: 100});
  assert.deepEqual(indicatorPosition({x: 0, width: 100, barWidth: 300, variant: 'secondary', rtl: true}), {start: 200, width: 100});
});

test('RTL primary: the pill is centred on the mirrored tab', () => {
  // Physical centre 250 is 50 from the right edge; the pill starts 16 earlier.
  assert.deepEqual(indicatorPosition({x: 200, width: 100, barWidth: 300, variant: 'primary', rtl: true}), {start: 34, width: 32});
});

test('RTL and LTR mirror each other: the physical centre is the same either way', () => {
  const ltr = indicatorPosition({x: 100, width: 100, barWidth: 300, variant: 'primary', rtl: false});
  const rtl = indicatorPosition({x: 100, width: 100, barWidth: 300, variant: 'primary', rtl: true});
  assert.equal(ltr.start, 134);
  assert.equal(rtl.start, 300 - 134 - 32);
});

test('inferRtl reads the direction from the measured tabs, whatever set it', () => {
  assert.equal(inferRtl([0, 100, 200], true), false);
  assert.equal(inferRtl([200, 100, 0], false), true);
  assert.equal(inferRtl([0], true), true, 'one tab: the fallback');
  assert.equal(inferRtl([0, undefined], false), false, 'not all measured: the fallback');
});
