import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tabDomId, tabPanelAttrs, indicatorStyle, indicatorTravel, revealOffset, tabArrowStep, tabStopIndex, stripGrow} from './tabsLayout.ts';

test('tabDomId: an idPrefix with a space or punctuation is sanitised too, and stays distinct', () => {
  const id = tabDomId('my demo/1', 'tab', 'one');
  assert.equal(/^[A-Za-z0-9_-]+$/.test(id), true);
  assert.notEqual(tabDomId('a b', 'tab', 'k'), tabDomId('a_b', 'tab', 'k'));
  assert.equal(tabDomId('demo', 'tab', 'one'), 'demo-tab-one');
  const a = tabPanelAttrs('my demo', 'k');
  assert.equal(/\s/.test(a.id + a['aria-labelledby']), false);
});

/*
 * What guards the Tabs indicator, and what it cannot catch.
 *
 * The indicator's WHOLE style comes from `indicatorStyle` (pure). These tests pin its result: a logical `start`, never
 * `left`/`right`, mirrored in RTL. Tabs adds one transform to it, `indicatorTravel`, pinned here as the identity at rest. node:test cannot render Tabs (no react-test-renderer), so a regression that bypasses the
 * builder inside Tabs.tsx is caught only by (a) the last test, a token check that Tabs.tsx uses `indicatorStyle` outside
 * comments (aliasing and line breaks tolerated) and has no `left:` key, and (b) the web stories IndicatorUnderTab*, which
 * measure the real indicator in LTR and in an RTL frame. Limits, stated plainly: on web a physical `left` equals `start` in
 * LTR, so no web story sees it there (the RTL frame does see a wrong offset); a physical offset added through a computed key
 * (`['le' + 'ft']`) passes the token check and only the RTL story can catch it; a call that stays in the file but whose result
 * is not applied passes the token check and is caught only by the stories if the offset is wrong; native I18nManager RTL
 * (where React Native swaps `left`) has never been run on a device.
 */
const bar = {x: 10, width: 80, barWidth: 300, variant: 'secondary', color: '#123'};

test('indicatorStyle: a logical start and no physical left/right, LTR', () => {
  const st = indicatorStyle({...bar, rtl: false});
  assert.equal(st.start, 10);
  assert.equal(st.width, 80);
  assert.equal('left' in st, false);
  assert.equal('right' in st, false);
  assert.equal(st.position, 'absolute');
  assert.equal(st.backgroundColor, '#123');
});

test('indicatorStyle: RTL measures from the start edge, so it mirrors', () => {
  const st = indicatorStyle({...bar, rtl: true});
  assert.equal(st.start, 300 - 10 - 80);
  assert.equal('left' in st || 'right' in st, false);
});

test('indicatorStyle: primary is a 32dp pill centred under the tab', () => {
  const st = indicatorStyle({...bar, variant: 'primary', rtl: false});
  assert.equal(st.width, 32);
  assert.equal(st.start, 10 + 40 - 16);
  assert.equal(indicatorStyle({...bar, variant: 'primary', rtl: true}).start, 300 - 34 - 32);
});

test('tabDomId: "-" is encoded too, so the joiner is unambiguous', () => {
  assert.notEqual(tabDomId('a', 'tab', 'b-tab-c'), tabDomId('a-tab-b', 'tab', 'c'));
  assert.equal(/^[A-Za-z0-9_-]+$/.test(tabDomId('x-y', 'panel', 'k-1')), true);
});

test('Tabs.tsx uses indicatorStyle for the indicator (tokens outside comments, alias and line breaks tolerated)', () => {
  const src = readFileSync(new URL('./Tabs.tsx', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/gm, ' ');
  const alias = /\bindicatorStyle\s+as\s+(\w+)/.exec(src)?.[1] ?? 'indicatorStyle';
  assert.match(src, /import\s*\{[^}]*\bindicatorStyle\b[^}]*\}\s*from\s*'\.\/tabsLayout'/);
  assert.match(src, new RegExp('\\b' + alias + '\\s*\\('));
  assert.doesNotMatch(src, /\bleft\s*:/);
  assert.doesNotMatch(src, /\bindicatorPosition\b/, 'the builder is the only path to the offset');
});

test('tabDomId keeps a key with spaces or punctuation a valid, distinct id token', () => {
  assert.equal(/^[A-Za-z0-9_-]+$/.test(tabDomId('p', 'tab', 'my tab/1')), true);
  assert.notEqual(tabDomId('p', 'tab', 'a b'), tabDomId('p', 'tab', 'a_b'));
  assert.equal(tabDomId('p', 'panel', 'one'), 'p-panel-one');
});

test('tabPanelAttrs: the panel id and aria-labelledby match the ids Tabs gives the tab', () => {
  const a = tabPanelAttrs('demo', 'my tab');
  assert.equal(a.role, 'tabpanel');
  assert.equal(a.id, tabDomId('demo', 'panel', 'my tab'));
  assert.equal(a['aria-labelledby'], tabDomId('demo', 'tab', 'my tab'));
  assert.equal(/\s/.test(a.id + a['aria-labelledby']), false);
});

test('tabArrowStep: LTR moves ArrowRight forward and ArrowLeft back', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: 'ltr', xs: [0, 100, 200], flag: false}), 1);
  assert.equal(tabArrowStep('ArrowLeft', {domDirection: 'ltr', xs: [0, 100, 200], flag: false}), -1);
});
test('tabArrowStep: RTL by the app flag (no DOM direction) inverts', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: undefined, xs: [], flag: true}), -1);
  assert.equal(tabArrowStep('ArrowLeft', {domDirection: undefined, xs: [], flag: true}), 1);
});
test('tabArrowStep: RTL by DOM direction alone inverts, even with the flag off', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: 'rtl', xs: [200, 100, 0], flag: false}), -1);
  assert.equal(tabArrowStep('ArrowLeft', {domDirection: 'rtl', xs: [200, 100, 0], flag: false}), 1);
});
test('tabArrowStep: the DOM direction wins over a stale flag', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: 'ltr', xs: [0, 100], flag: true}), 1);
});
test('tabArrowStep: single tab and unmeasured tabs fall back to the flag', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: undefined, xs: [0], flag: true}), -1);
  assert.equal(tabArrowStep('ArrowRight', {domDirection: undefined, xs: [undefined, undefined], flag: false}), 1);
  assert.equal(tabArrowStep('ArrowRight', {domDirection: undefined, xs: [undefined, 100], flag: true}), -1);
});
test('tabArrowStep: measured layout decides when there is no DOM direction', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: undefined, xs: [200, 100, 0], flag: false}), -1);
});
test('tabArrowStep: other keys have no step', () => {
  assert.equal(tabArrowStep('Home', {domDirection: 'rtl', xs: [], flag: true}), 0);
  assert.equal(tabArrowStep('ArrowUp', {domDirection: 'ltr', xs: [], flag: false}), 0);
});

test('tabStopIndex: the selected tab is the tab stop; an activeKey that matches no tab falls back to the first tab', () => {
  const keys = ['overview', 'activity', 'files'];
  assert.equal(tabStopIndex(keys, 'activity'), 1);
  assert.equal(tabStopIndex(keys, 'nope'), 0);
  assert.equal(tabStopIndex(keys, undefined), 0);
  assert.equal(tabStopIndex([], 'nope'), -1);
});

test('tabStopIndex: duplicate keys take the first match, so there is still exactly one tab stop', () => {
  assert.equal(tabStopIndex(['a', 'a'], 'a'), 0);
  assert.equal(tabStopIndex(['x', 'a', 'a'], 'a'), 1);
});

const three = [{x: 0, width: 100}, {x: 100, width: 60}, {x: 160, width: 140}];
/** Piecewise linear, as `Animated` interpolates. */
const at = (t, out, v) => {
  const i = Math.min(t.inputRange.length - 2, Math.max(0, t.inputRange.findLastIndex((r) => r <= v)));
  const [a, b] = [t.inputRange[i], t.inputRange[i + 1]];
  return out[i] + ((out[i + 1] - out[i]) * (v - a)) / (b - a);
};

test('indicatorTravel: at rest on the active tab nothing is moved or scaled, so indicatorStyle alone places it', () => {
  for (const variant of ['primary', 'secondary']) {
    for (const i of [0, 1, 2]) {
      const t = indicatorTravel(three, i, variant);
      assert.equal(at(t, t.translateX, i), 0);
      assert.equal(at(t, t.scaleX, i), 1);
    }
  }
});

test('indicatorTravel: at another index the indicator covers that tab, whatever tab is active', () => {
  for (const active of [0, 1, 2]) {
    const t = indicatorTravel(three, active, 'secondary');
    const base = three[active];
    three.forEach((tab, i) => {
      assert.equal(base.x + base.width / 2 + at(t, t.translateX, i), tab.x + tab.width / 2);
      assert.ok(Math.abs(base.width * at(t, t.scaleX, i) - tab.width) < 1e-9);
    });
  }
});

test('indicatorTravel: the primary pill keeps its width while it slides', () => {
  assert.deepEqual(indicatorTravel(three, 2, 'primary').scaleX, [1, 1, 1]);
});

test('indicatorTravel: x is physical, so right to left (first tab at the right) moves the other way with no sign to flip', () => {
  const t = indicatorTravel([{x: 200, width: 100}, {x: 100, width: 100}, {x: 0, width: 100}], 0, 'primary');
  assert.deepEqual(t.translateX, [0, -100, -200]);
});

test('indicatorTravel: unmeasured tabs are left out, a single tab still gives a valid range, and an unmeasured active tab gives none', () => {
  const t = indicatorTravel([three[0], undefined, three[2]], 2, 'primary');
  assert.deepEqual(t.inputRange, [0, 2]);
  const one = indicatorTravel([three[0]], 0, 'secondary');
  assert.equal(one.inputRange.length, 2);
  assert.deepEqual([one.translateX, one.scaleX], [[0, 0], [1, 1]]);
  assert.equal(indicatorTravel([three[0], undefined], 1, 'primary'), undefined);
  assert.equal(indicatorTravel([], 0, 'primary'), undefined);
});

const strip = {viewport: 300, content: 900, peek: 48};
test('revealOffset: a tab already in view does not move the strip', () => {
  assert.equal(revealOffset({...strip, x: 100, width: 90, offset: 0}), undefined);
  assert.equal(revealOffset({...strip, x: 210, width: 90, offset: 0}), undefined, 'flush with the edge is in view');
});
test('revealOffset: a tab past an edge comes in with part of its neighbour', () => {
  assert.equal(revealOffset({...strip, x: 400, width: 100, offset: 0}), 400 + 100 + 48 - 300);
  assert.equal(revealOffset({...strip, x: 250, width: 100, offset: 0}), 250 + 100 + 48 - 300, 'cut by the end edge');
  assert.equal(revealOffset({...strip, x: 200, width: 100, offset: 400}), 200 - 48);
});
test('revealOffset: the first and last tabs stop at the ends of the strip', () => {
  assert.equal(revealOffset({...strip, x: 0, width: 100, offset: 400}), 0);
  assert.equal(revealOffset({...strip, x: 800, width: 100, offset: 0}), 600);
});
test('revealOffset: the tab wins over the peek in a narrow strip, and a tab wider than the strip shows its beginning', () => {
  const o = revealOffset({viewport: 120, content: 900, peek: 48, x: 400, width: 100, offset: 0});
  assert.ok(o <= 400 && o + 120 >= 500);
  assert.equal(revealOffset({viewport: 80, content: 900, peek: 48, x: 400, width: 100, offset: 0}), 400);
});
test('revealOffset: nothing to do when everything fits or nothing is measured', () => {
  assert.equal(revealOffset({viewport: 300, content: 280, peek: 48, x: 190, width: 90, offset: 0}), undefined);
  assert.equal(revealOffset({viewport: 0, content: 900, peek: 48, x: 400, width: 90, offset: 0}), undefined);
});

test('the DOM direction wins when the layout says the opposite', () => {
  assert.equal(tabArrowStep('ArrowRight', {domDirection: 'ltr', xs: [200, 100, 0], flag: true}), 1);
  assert.equal(tabArrowStep('ArrowRight', {domDirection: 'rtl', xs: [0, 100, 200], flag: false}), -1);
});

test('a scrollable strip does not grow, unless the caller sizes it with flex or flexGrow', () => {
  assert.deepEqual(stripGrow(undefined), {flexGrow: 0});
  assert.deepEqual(stripGrow({}), {flexGrow: 0});
  assert.equal(stripGrow({flex: 1}), null);
  assert.equal(stripGrow({flexGrow: 1}), null);
});
