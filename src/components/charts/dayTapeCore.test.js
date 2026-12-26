import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogueSlugs, loadScheme, loadBaseline} from '../../theme/catalogue-node.js';
import {resolveColors, BASELINE_SEED, loadVariantEngine} from '../../theme/resolve.js';
import {themeMeta} from '../../theme/themes.js';
import {describeDay, pickTicks, placeNow, placeSpans, tapeColors, timeFormatter} from './dayTapeCore.ts';

/* 9:00 to 19:00 in Sao Paulo (UTC-3), on a day whose UTC date is the same. */
const at = (h, m = 0) => Date.UTC(2026, 11, 23, h + 3, m);
const ZONE = 'America/Sao_Paulo';
const hours = (ticks) => ticks.map((t) => (t - at(0)) / 3600e3);

test('spans are placed as shares of the day, in time order', () => {
  const p = placeSpans([{start: at(14), end: at(15), state: 'free'}, {start: at(9), end: at(10), state: 'done'}], at(9), at(19));
  assert.deepEqual(p.map((s) => [s.state, s.at, s.size]), [['done', 0, 0.1], ['free', 0.5, 0.1]]);
});
test('ISO strings and epoch milliseconds are the same instant', () => {
  const iso = placeSpans([{start: '2026-12-23T10:00:00-03:00', end: '2026-12-23T13:30:00Z', state: 'next'}], at(9), at(19));
  assert.deepEqual(iso.map((s) => [s.at, s.size]), [[0.1, 0.05]]);
});
test('a span is cut at the edges of the day; one outside, reversed or unreadable is left out', () => {
  const p = placeSpans([
    {start: at(8), end: at(10), state: 'booked'}, {start: at(18), end: at(21), state: 'free'},
    {start: at(6), end: at(9), state: 'done'}, {start: at(12), end: at(11), state: 'break'}, {start: 'soon', end: at(12), state: 'break'},
  ], at(9), at(19));
  assert.deepEqual(p.map((s) => [s.state, s.at, s.size]), [['booked', 0, 0.1], ['free', 0.9, 0.1]]);
});
test('a day without a length has no tape', () => {
  for (const [a, b] of [[at(9), at(9)], [at(19), at(9)], ['x', at(9)], [at(9), NaN]]) assert.equal(placeSpans([], a, b), null);
});

test('now is placed only while the day is open', () => {
  assert.equal(placeNow(at(14), at(9), at(19)), 0.5);
  assert.equal(placeNow(at(9), at(9), at(19)), 0);
  assert.equal(placeNow(at(19), at(9), at(19)), 1);
  for (const n of [at(8, 59), at(19, 1), null]) assert.equal(placeNow(n, at(9), at(19)), null);
});

test('the scale keeps both ends and drops hours as the room shrinks', () => {
  assert.deepEqual(hours(pickTicks(at(9), at(19), ZONE, 1200, 56)), [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  assert.deepEqual(hours(pickTicks(at(9), at(19), ZONE, 328, 56)), [9, 12, 14, 16, 19]);
  assert.deepEqual(hours(pickTicks(at(9), at(19), ZONE, 240, 56)), [9, 15, 19]);
  assert.deepEqual(hours(pickTicks(at(9), at(19), ZONE, 328, 112)), [9, 19]);
  assert.deepEqual(hours(pickTicks(at(9), at(19), ZONE, 90, 112)), [9]);
});
test('labels of the scale never come closer than the room they need', () => {
  for (let width = 60; width <= 1400; width += 20) for (const room of [56, 84, 112]) {
    const t = pickTicks(at(8, 30), at(20, 15), ZONE, width, room);
    for (let i = 1; i < t.length; i++) assert.ok(((t[i] - t[i - 1]) / (at(20, 15) - at(8, 30))) * width >= room - 1e-6, `${width}/${room}`);
  }
});
test('an hour keeps clear of the label at each end, which starts at the edge, however wide the words are up to the room', () => {
  /* Any label may take the whole room: "10:30 AM", or an hour in Korean, which comes with its half of the day. */
  for (const [open, close] of [[at(10, 30), at(19, 30)], [at(10), at(20)], [at(9), at(19)]]) for (const room of [56, 64, 128]) {
    for (let width = 120; width <= 1400; width += 3) {
      const t = pickTicks(open, close, ZONE, width, room), x = t.slice(1, -1).map((ms) => ((ms - open) / (close - open)) * width);
      if (t.length === 2) assert.ok(width >= 2 * room, `${width}: two ends`);
      if (x.length) assert.ok(x[0] - room / 2 >= room - 1e-6 && width - x.at(-1) - room / 2 >= room - 1e-6, `${width}/${room}: ${x}`);
    }
  }
});
test('the hour that comes twice when the clocks go back does not crowd the scale', () => {
  const [a, b] = ['2026-10-24T20:00:00+02:00', '2026-10-25T08:00:00+01:00'].map(Date.parse);
  for (let width = 240; width <= 700; width += 10) {
    const t = pickTicks(a, b, 'Europe/Paris', width, 56);
    for (let i = 1; i < t.length; i++) assert.ok(((t[i] - t[i - 1]) / (b - a)) * width >= 56 - 1e-6, `${width}`);
  }
});
test('a range of weeks, such as a start that was never filled in, gets its two ends and no walk through its hours', () => {
  assert.deepEqual(pickTicks(at(9), at(9 + 24 * 20), ZONE, 1e6, 56), [at(9), at(9 + 24 * 20)]);
});
test('whole hours are those of the place, also in a zone half an hour off and across a clock change', () => {
  const india = pickTicks('2026-12-23T09:00:00+05:30', '2026-12-23T12:00:00+05:30', 'Asia/Kolkata', 600, 56);
  assert.deepEqual(india.map((t) => timeFormatter('en-GB', 'Asia/Kolkata')(t)), ['09', '10', '11', '12']);
  /* 29 March 2026: Paris skips from 2:00 to 3:00. */
  const paris = pickTicks('2026-03-29T00:00:00+01:00', '2026-03-29T06:00:00+02:00', 'Europe/Paris', 600, 56);
  assert.deepEqual(paris.map((t) => timeFormatter('en-GB', 'Europe/Paris')(t)), ['00', '01', '03', '04', '05', '06']);
});

test('times are written in the zone and locale of the place, whatever the machine is set to', () => {
  const us = timeFormatter('en-US', ZONE);
  assert.deepEqual([us(at(9)), us(at(9, 30)), us(at(9), true)], ['9 AM', '9:30 AM', '9:00 AM']);
  assert.equal(timeFormatter('en-GB', 'Asia/Tokyo')(at(9), true), '21:00');
});

const day = placeSpans([
  {start: at(9), end: at(10), state: 'done'}, {start: at(10), end: at(11), state: 'done'}, {start: at(11), end: at(11, 30), state: 'next'},
  {start: at(12), end: at(13), state: 'break'}, {start: at(14), end: at(15), state: 'free'}, {start: at(15), end: at(16), state: 'booked'},
], at(9), at(19));
const time = (ms) => timeFormatter('en-GB', ZONE)(ms, true);

test('the summary says every state the drawing shows, and the time', () => {
  assert.equal(describeDay(day, at(9), at(19), at(10, 18), time),
    'Day from 9:00 to 19:00: 2 done, next from 11:00 to 11:30, 1 more booked, break from 12:00 to 13:00, free from 14:00 to 15:00. Now 10:18.');
});
test('the summary leaves out what is not there', () => {
  assert.equal(describeDay([], at(9), at(19), at(20), time), 'Day from 9:00 to 19:00.');
});
test('every word can be replaced, one at a time, and an empty part is dropped', () => {
  const said = describeDay(day, at(9), at(19), at(10, 18), time, {
    day: (a, b) => `Journee ${a}-${b}`, done: (n) => `${n} faits`, next: (a) => `suivant ${a}`, booked: () => '', break: (a, b) => `pause ${a}-${b}`,
    free: (a, b) => `libre ${a}-${b}`, now: (t) => `Il est ${t}`,
  });
  assert.equal(said, 'Journee 9:00-19:00: 2 faits, suivant 11:00, pause 12:00-13:00, libre 14:00-15:00. Il est 10:18.');
  assert.match(describeDay(day, at(9), at(19), null, time, {done: undefined}), /2 done/);
});

const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('marks reach 3:1, and the hours 4.5:1, in every scheme, mode and contrast level, on both tones', async () => {
  await loadVariantEngine();
  const schemes = [['baseline', await loadBaseline()]];
  for (const slug of catalogueSlugs()) schemes.push([slug, await loadScheme(slug)]);
  assert.ok(schemes.length > 90);
  const grounds = {surface: ['surface', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHighest'], inverse: ['inverseSurface']};
  const low = [];
  for (const [slug, scheme] of schemes) for (const mode of ['light', 'dark']) for (const level of ['standard', 'medium', 'high']) {
    const colors = resolveColors({base: scheme[mode], mode, level, catalogueSeed: slug === 'baseline' ? BASELINE_SEED : themeMeta[slug]?.seed});
    for (const tone of ['surface', 'inverse']) for (const ground of grounds[tone]) {
      const t = tapeColors(colors, tone);
      for (const [name, min] of [['ink', 4.5], ['accent', 3], ['mark', 4.5]]) {
        const r = ratio(t[name], colors[ground]);
        if (r < min) low.push(`${slug} ${mode} ${level} ${name} on ${ground}: ${r.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(low, []);
});
