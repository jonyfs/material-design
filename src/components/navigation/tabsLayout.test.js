import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tabDomId, tabPanelAttrs, indicatorStyle, tabArrowStep, tabStopIndex} from './tabsLayout.ts';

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
 * `left`/`right`, mirrored in RTL. node:test cannot render Tabs (no react-test-renderer), so a regression that bypasses the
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
