// Chart text helpers: tick formatting, label thinning and truncation (node:test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {formatTick, formatTicks, legendSlices, labelWidth, dodgeLabels, thinLabels, fitLabels, keepApart, labelRoom, truncateLabel, tickLabelWidth, placeLabels, blend, contrastRatio, readableOn} from './chartText.js';

test('formatTick keeps small numbers plain and compacts large ones', () => {
  assert.equal(formatTick(0), '0');
  assert.equal(formatTick(25), '25');
  assert.equal(formatTick(2.5), '2.5');
  assert.equal(formatTick(1200), '1.2k');
  assert.equal(formatTick(15000), '15k');
  assert.equal(formatTick(2500000), '2.5M');
  assert.equal(formatTick(-1200), '-1.2k');
});

test('formatTick never prints float noise', () => {
  assert.equal(formatTick(0.1 + 0.2), '0.3');
  assert.equal(formatTick(1.0000000001), '1');
});

test('formatTick appends a short unit', () => {
  assert.equal(formatTick(40, {unit: '%'}), '40%');
  assert.equal(formatTick(40, {unit: 'k'}), '40k');
  assert.equal(formatTick(1200, {unit: '%'}), '1.2k%');
});

test('thinLabels shows every label when they fit', () => {
  assert.deepEqual(thinLabels(['Q1', 'Q2', 'Q3', 'Q4'], 400, 7), [0, 1, 2, 3]);
});

test('thinLabels drops labels evenly, always keeping first and last', () => {
  const labels = Array.from({length: 30}, (_, i) => 'Day ' + (i + 1));
  const idx = thinLabels(labels, 300, 6);
  assert.equal(idx[0], 0);
  assert.equal(idx[idx.length - 1], 29);
  assert.ok(idx.length < 30 && idx.length >= 2);
  // the room each kept label gets, measured by the smallest gap between neighbours
  const minGap = Math.min(...idx.slice(1).map((v, i) => v - idx[i]));
  const slotPx = (300 / 29) * minGap;
  assert.ok(slotPx >= 'Day 30'.length * 6, 'kept labels do not overlap');
});

test('thinLabels handles empty, single and zero width', () => {
  assert.deepEqual(thinLabels([], 300, 6), []);
  assert.deepEqual(thinLabels(['Only'], 300, 6), [0]);
  assert.deepEqual(thinLabels(['a', 'b', 'c'], 0, 6), [0, 2]);
});

test('truncateLabel shortens with an ellipsis and keeps short text', () => {
  assert.equal(truncateLabel('Short', 10), 'Short');
  assert.equal(truncateLabel('Customer acquisition cost', 12), 'Customer ac…');
  assert.equal(truncateLabel('abc', 0), '');
  assert.equal(truncateLabel('abc', 1), '…');
});

test('tickLabelWidth sizes the gutter to the widest formatted tick', () => {
  // Never narrower than the caller's per-character width, plus the 12px gap...
  assert.ok(tickLabelWidth(['0', '25', '50'], 6) >= 12 + 12);
  assert.ok(tickLabelWidth(['0', '1.2k', '10k'], 6) >= 24 + 12);
  // ...and not much wider for plain digit labels (the old exact values were 24 and 36): a gutter that grew
  // without bound would squeeze the plot.
  assert.ok(tickLabelWidth(['0', '25', '50'], 6) <= 12 + 12 + 6);
  assert.ok(tickLabelWidth(['0', '1.2k', '10k'], 6) <= 24 + 12 + 6);
  assert.equal(tickLabelWidth([], 6), 12);
  // ...and at least the measured width of the widest label: "100%" was cut by an average-glyph gutter.
  assert.ok(tickLabelWidth(['0%', '100%'], 6.4) >= labelWidth('100%') + 12);
  assert.ok(tickLabelWidth(['0MW', '1kMW'], 6.4) > 4 * 6.4 + 12);
});

test('labelWidth estimates conservatively by glyph class, letter spacing included', () => {
  assert.equal(labelWidth(''), 0);
  // Wide glyphs are wider than the 6.4px average the charts used at 11px: "WWWWWW" overflowed its box.
  assert.ok(labelWidth('WWWWWW') > 6 * 6.4 * 1.15);
  assert.ok(labelWidth('MMMM%') > 5 * 6.4 * 1.15);
  // Narrow glyphs are not inflated to the wide size.
  assert.ok(labelWidth('1111') < labelWidth('WWWW'));
  assert.ok(labelWidth('illi') < labelWidth('mmmm'));
  // Letter spacing adds per character, font size scales the glyphs.
  assert.ok(Math.abs(labelWidth('abc', {letterSpacing: 1}) - labelWidth('abc', {letterSpacing: 0}) - 3) < 1e-9);
  assert.ok(labelWidth('abc', {fontSize: 22}) > 1.9 * labelWidth('abc', {fontSize: 11}) - 3);
  // A label at least as wide as the old estimates it replaces (average glyph plus 15%): the Linux CI font
  // measured "February" at 61px and "100%" at 33px.
  assert.ok(labelWidth('February') + 8 >= 61);
  assert.ok(labelWidth('100%') >= 33);
});


test('placeLabels clamps boxes inside the container', () => {
  const out = placeLabels([2, 298], 84, 300);
  assert.equal(out[0].left, 0);
  assert.equal(out[1].left, 216);
});

test('placeLabels drops a box that would touch its neighbour in the same lane', () => {
  // lanes alternate: 0 and 2 share a lane, 1 and 3 share the other
  const out = placeLabels([40, 60, 70, 200], 84, 400);
  assert.deepEqual(out.map(o => o.show), [true, true, false, true]);
});

test('placeLabels keeps everything when there is room', () => {
  const out = placeLabels([50, 150, 250, 350], 84, 400);
  assert.ok(out.every(o => o.show));
});

test('formatTick rolls 999999 over to 1M, never 1000k', () => {
  assert.equal(formatTick(999999), '1M');
  assert.equal(formatTick(999950), '1M');
  assert.equal(formatTick(-999999), '-1M');
  assert.equal(formatTick(999999999), '1B');
  assert.equal(formatTick(999949), '999.9k');
});

test('placeLabels does not depend on input order (events at 300, 150, 50 in 400px)', () => {
  const out = placeLabels([300, 150, 50], 60, 400);
  assert.deepEqual(out.map((o) => o.show), [true, true, true]);
  assert.deepEqual(out.map((o) => o.left), [270, 120, 20]);
});

test('placeLabels still drops a label that touches its neighbour in the same lane, whatever the order', () => {
  const out = placeLabels([100, 300, 110], 60, 400, 1);
  // sorted by position: 100, 110, 300 -> the one at 110 overlaps the one at 100
  assert.deepEqual(out.map((o) => o.show), [true, true, false]);
});

test('readableOn keeps text at 4.5:1 on every heat tint, light and dark', () => {
  const themes = [
    {surface: '#fef7ff', onSurface: '#1d1b20', primary: '#6750a4'},
    {surface: '#141218', onSurface: '#e6e0e9', primary: '#d0bcff'},
  ];
  for (const th of themes) {
    for (let i = 0; i <= 100; i++) {
      const bg = blend(th.primary, th.surface, 0.14 + 0.72 * (i / 100));
      const fg = readableOn(bg, [th.onSurface]);
      assert.ok(contrastRatio(fg, bg) >= 4.5, `${th.primary} at ${i}%: ${fg} on ${bg} = ${contrastRatio(fg, bg).toFixed(2)}`);
    }
  }
});

test('readableOn prefers the theme text colour when it already reads', () => {
  assert.equal(readableOn('#fef7ff', ['#1d1b20']), '#1d1b20');
});

import {parseColor, comboLegendSeries} from './chartText.js';

test('parseColor accepts #rgb, #rrggbb, rgb() and rgba()', () => {
  assert.deepEqual(parseColor('#fff'), [255, 255, 255]);
  assert.deepEqual(parseColor('#1d1b20'), [29, 27, 32]);
  assert.deepEqual(parseColor('rgb(255, 0, 128)'), [255, 0, 128]);
  assert.deepEqual(parseColor('rgba(0,0,0,.5)'), [0, 0, 0]);
  assert.deepEqual(parseColor('rgb(0 128 255 / 40%)'), [0, 128, 255]);
});
test('parseColor returns null for anything else', () => {
  assert.equal(parseColor('red'), null);
  assert.equal(parseColor('#12'), null);
  assert.equal(parseColor(undefined), null);
  assert.equal(parseColor('rgb(300, 0, 0)'), null);
});
test('readableOn works with #rgb and rgb() backgrounds', () => {
  assert.equal(readableOn('#fff', ['#1d1b20']), '#1d1b20');
  assert.equal(readableOn('rgb(0, 0, 0)', ['#1d1b20']), '#ffffff');
  assert.equal(readableOn('rgba(254, 247, 255, 1)', ['#1d1b20']), '#1d1b20');
});
test('readableOn falls back to the first preferred colour, with a dev warning, on an unreadable background', () => {
  const seen = [];
  const orig = console.warn;
  console.warn = (m) => seen.push(m);
  try {
    assert.equal(readableOn('not-a-colour', ['#123456']), '#123456');
    assert.equal(readableOn('not-a-colour-b', []), '#000000');
  } finally { console.warn = orig; }
  assert.equal(seen.length, 2);
  assert.match(seen[0], /readableOn/);
});
test('comboLegendSeries lists only the drawn series and keeps their colour index', () => {
  assert.deepEqual(comboLegendSeries({bars: {data: [1]}, line: {data: [2]}}, 'Bars', 'Line'), [{label: 'Bars', index: 0}, {label: 'Line', index: 1}]);
  assert.deepEqual(comboLegendSeries({bars: {data: [1], label: 'Sales'}}, 'Bars', 'Line'), [{label: 'Sales', index: 0}]);
  assert.deepEqual(comboLegendSeries({line: {data: [2], label: 'Rate'}}, 'Bars', 'Line'), [{label: 'Rate', index: 1}]);
  assert.deepEqual(comboLegendSeries({bars: {data: []}, line: {data: []}}, 'Bars', 'Line'), []);
});

import {comboAriaLabel, blend as blend2, readableOn as readable2} from './chartText.js';

test('comboAriaLabel: no dangling separator when only bars or only a line is drawn', () => {
  const both = comboAriaLabel({title: 'Orders', bars: {data: [1, 5], label: 'Orders'}, line: {data: [2, 9], label: 'Rate'}, barUnit: '', lineUnit: '%'});
  assert.equal(both, 'Orders. Orders 1 to 5 on the left axis; Rate 2% to 9% on the right axis.');
  const bars = comboAriaLabel({title: 'Orders', bars: {data: [1, 5]}});
  assert.equal(bars, 'Orders. bars 1 to 5 on the left axis.');
  assert.ok(!/;\s*$/.test(bars));
  const line = comboAriaLabel({line: {data: [2, 9]}, lineUnit: '%'});
  assert.equal(line, 'Combo chart. line 2% to 9% on the right axis.');
});
test('readableOn warns once per unreadable colour', () => {
  const seen = []; const orig = console.warn; console.warn = (m) => seen.push(m);
  try {
    readable2('not-a-colour-1', ['#123456']); readable2('not-a-colour-1', ['#123456']); readable2('not-a-colour-2', ['#123456']);
  } finally { console.warn = orig; }
  assert.equal(seen.length, 2);
});
test('blend warns once for an unreadable colour and still returns a colour', () => {
  const seen = []; const orig = console.warn; console.warn = (m) => seen.push(m);
  let out;
  try { out = blend2('nope-fg', '#ffffff', 0.5); blend2('nope-fg', '#ffffff', 0.5); } finally { console.warn = orig; }
  assert.match(out, /^#[0-9a-f]{6}$/);
  assert.equal(seen.length, 1);
  assert.match(seen[0], /blend/);
});

test('formatTick with the tick step keeps neighbouring ticks distinct', () => {
  // 1000..1010 in steps of 2.5 all compacted to "1k", so the axis printed the same label five times.
  const ticks = [1000, 1002.5, 1005, 1007.5, 1010];
  const out = ticks.map(t => formatTick(t, {step: 2.5}));
  assert.equal(new Set(out).size, ticks.length);
  assert.deepEqual(out, ['1000', '1002.5', '1005', '1007.5', '1010']);
  // A step the unit can show keeps the compact form.
  assert.equal(formatTick(15000, {step: 5000}), '15k');
  assert.equal(formatTick(1500, {step: 100}), '1.5k');
});

test('formatTicks formats a whole axis with its own step, so the gutter is sized for the labels it prints', () => {
  // The gutter width was measured from formatTick(t) without the step ("1k") while the axis printed "1002.5",
  // so the label was clipped to "10…" in a 28px gutter.
  const ticks = [1000, 1002.5, 1005, 1007.5, 1010];
  assert.deepEqual(formatTicks(ticks), ['1000', '1002.5', '1005', '1007.5', '1010']);
  assert.deepEqual(formatTicks([0, 5000, 10000], {unit: '%'}), ['0%', '5k%', '10k%']);
  assert.deepEqual(formatTicks([7]), ['7']);
  assert.deepEqual(formatTicks([]), []);
});

test('formatTicks adds precision until close large values print distinct labels', () => {
  // 1.25M rounded to one decimal printed "1.3M", the same as its neighbour.
  assert.deepEqual(formatTicks([1.2e6, 1.25e6, 1.3e6]), ['1.2M', '1.25M', '1.3M']);
  assert.deepEqual(formatTicks([1.2e6, 1.24e6, 1.3e6, 1.35e6]), ['1.2M', '1.24M', '1.3M', '1.35M']);
  assert.deepEqual(formatTicks([1, 1.001, 1.002]), ['1', '1.001', '1.002']);
  // A label must not misstate its tick by a large part of the step either: 1.25M is not "1.3M".
  assert.deepEqual(formatTicks([1e6, 1.25e6, 1.5e6]), ['1M', '1.25M', '1.5M']);
  assert.deepEqual(formatTicks([1000, 1250, 1500]), ['1k', '1.25k', '1.5k']);
  // Ticks that already read apart keep the short form.
  assert.deepEqual(formatTicks([0, 5e5, 1e6, 1.5e6]), ['0', '500k', '1M', '1.5M']);
  assert.deepEqual(formatTicks([0, 0.25, 0.5]), ['0', '0.25', '0.5']);
});

test('dodgeLabels moves close labels apart, keeps order, stays inside the band', () => {
  const out = dodgeLabels([50, 51, 52, 20, 21, 80], 16, 0, 200);
  const sorted = [...out].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 16 - 1e-9);
  // order by input value is kept, and a label far from the others stays put
  assert.ok(out[0] < out[1] && out[1] < out[2] && out[3] < out[4]);
  assert.equal(dodgeLabels([50, 51, 150], 16, 0, 200)[2], 150);
  // pushed back inside [lo, hi] at the edges
  const edge = dodgeLabels([198, 199, 200], 16, 0, 200);
  assert.ok(Math.max(...edge) <= 200 && Math.min(...edge) >= 0);
  assert.deepEqual(dodgeLabels([10, 100], 16, 0, 200), [10, 100]);
  assert.deepEqual(dodgeLabels([], 16, 0, 200), []);
  // NaN (a missing value) passes through and takes no room
  assert.ok(Number.isNaN(dodgeLabels([NaN, 5], 16, 0, 200)[0]));
});

test('formatTick with a step does not misstate its tick by a tenth of the step or more', () => {
  // One decimal of a unit printed 1250 as "1.3k", 50 off a tick whose step is 250.
  assert.equal(formatTick(1250, {step: 250}), '1.25k');
  assert.equal(formatTick(1.25e6, {step: 2.5e5}), '1.25M');
  assert.equal(formatTick(1500, {step: 250}), '1.5k');
  assert.equal(formatTick(1250, {step: 250, unit: '%'}), '1.25k%');
});

test('formatTick without a step keeps two significant decimals when one would round the value off', () => {
  assert.equal(formatTick(1250), '1.25k');
  assert.equal(formatTick(1200), '1.2k');
  assert.equal(formatTick(15000), '15k');
});

test('formatTicks takes its decimals from the step, so very small steps still print distinct labels', () => {
  assert.deepEqual(formatTicks([0, 1e-7, 2e-7]), ['0', '1e-7', '2e-7'].map(Number).map(String));
  const tiny = formatTicks([0.5, 0.5000001, 0.5000002]);
  assert.equal(new Set(tiny).size, 3, tiny.join(', '));
});

test('legendSlices lists only parts that draw something, keeping each colour index', () => {
  assert.deepEqual(legendSlices([{label: 'Done', value: 5}, {label: 'Blocked', value: 0}, {label: 'Open', value: 3}, {value: 2}, {label: 'Neg', value: -1}]),
    [{label: 'Done', index: 0}, {label: 'Open', index: 2}]);
  assert.deepEqual(legendSlices([]), []);
});

test('gutters and thinning follow a larger labelSmall', () => {
  const big = {fontSize: 22, letterSpacing: 1};
  assert.ok(tickLabelWidth(['0', '100%'], 6.4, big) >= labelWidth('100%', big) + 12);
  assert.ok(tickLabelWidth(['0', '100%'], 6.4, big) >= 4 * (6.4 * 2 + 0.5) + 12);
  const labels = Array.from({length: 12}, (_, i) => `M${i}`);
  assert.ok(thinLabels(labels, 300, 6.4, big).length < thinLabels(labels, 300, 6.4).length);
});

test('a font given as its family name measures as it did', () => {
  assert.equal(tickLabelWidth(['100%'], 6.4, {fontFamily: 'Acme'}), tickLabelWidth(['100%'], 6.4, 'Acme'));
});

test('large end labels, pushed inwards by the edges, do not run into their neighbours', () => {
  const font = {fontSize: 22};
  const labels = ['Jan', 'Apr', 'Jul', 'Oct', 'Dec'];
  const centers = [101, 169, 236, 304, 349];
  const boxes = fitLabels(centers.map((center, i) => ({i, center, width: labelRoom(labels[i], 6.4, font)})), 360);
  assert.equal(boxes[0].i, 0);
  assert.equal(boxes.at(-1).i, 4);
  boxes.forEach((b, k) => {
    assert.ok(b.left >= 0 && b.left + b.width <= 360);
    if (k) assert.ok(b.left >= boxes[k - 1].left + boxes[k - 1].width);
  });
});

/* PR #473 N4: a theme may draw its labels in capitals, which are wider than what was passed in. */
test('an uppercase label is measured in capitals', () => {
  const font = {textTransform: 'uppercase'};
  assert.equal(labelWidth('revenue', font), labelWidth('REVENUE'));
  assert.equal(labelRoom('revenue', 6.4, font), labelRoom('REVENUE', 6.4));
  /* Capitals can also be more characters than what was passed in. */
  assert.equal(labelRoom('straße', 6.4, font), labelRoom('STRASSE', 6.4));
  assert.equal(labelWidth('revenue', {textTransform: 'none'}), labelWidth('revenue'));
});

test('keepApart splits the room two overlapping boxes share, and leaves the others alone', () => {
  assert.deepStrictEqual(keepApart([{i: 0, left: 60, width: 116}, {i: 1, left: 100, width: 116}]), [{i: 0, left: 60, width: 76}, {i: 1, left: 140, width: 76}]);
  const apart = [{i: 0, left: 0, width: 40}, {i: 1, left: 50, width: 40}];
  assert.deepStrictEqual(keepApart(apart), apart);
});

test('keepApart separates boxes that only touch, by 4px', () => {
  const [a, b] = keepApart([{i: 0, left: 0, width: 40}, {i: 1, left: 40, width: 40}]);
  assert.equal(b.left - (a.left + a.width), 4);
});

test('keepApart leaves overlapping boxes alone when their text does not collide', () => {
  const boxes = [{i: 0, left: 0, width: 48, ink: 12}, {i: 1, left: 30, width: 48, ink: 12}];
  assert.deepStrictEqual(keepApart(boxes), boxes);
});

test('keepApart does not move a label into an earlier one it had left alone', () => {
  // "North America" at three clamped slots: the first pair stands apart until the second pair is cut.
  const out = keepApart([0, 96.4, 135.2].map((left, i) => ({i, left, width: 184.8, ink: 91.64})));
  const half = (b) => Math.min(b.ink, b.width) / 2;
  for (let k = 1; k < out.length; k++) {
    const gap = out[k].left + out[k].width / 2 - half(out[k]) - (out[k - 1].left + out[k - 1].width / 2 + half(out[k - 1]));
    assert.ok(gap >= 4 - 1e-9, `labels ${k - 1} and ${k} are ${gap}px apart`);
  }
});

test('comboAriaLabel names only the series that have a sample', () => {
  assert.equal(comboAriaLabel({title: 'T', bars: {data: [NaN, null]}, line: {data: []}}), 'T.');
});

test('keepApart returns for any boxes, and leaves the text of boxes with room 4px apart', () => {
  let seed = 11;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const half = (b) => Math.min(b.ink ?? b.width, b.width) / 2;
  for (let run = 0; run < 20000; run++) {
    const boxes = Array.from({length: 3 + Math.floor(rand() * 6)}, (_, i) => ({
      i, left: rand() < 0.15 ? 0 : rand() * 200 / 3, width: rand() * 190 / 7, ...(rand() < 0.5 ? {ink: rand() * 80 / 3} : {}),
    })).sort((a, b) => a.left - b.left);
    const out = keepApart(boxes);
    out.forEach((b, k) => {
      assert.ok(b.width >= 0);
      if (!k || !b.width || !out[k - 1].width) return; // a box cut to nothing draws no text
      const gap = b.left + b.width / 2 - half(b) - (out[k - 1].left + out[k - 1].width / 2 + half(out[k - 1]));
      assert.ok(gap >= 4 - 1e-6, `run ${run}: ${gap}px`);
    });
  }
});
