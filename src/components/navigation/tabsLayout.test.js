import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tabDomId, tabPanelAttrs} from './tabsLayout.ts';

test('tabDomId: an idPrefix with a space or punctuation is sanitised too, and stays distinct', () => {
  const id = tabDomId('my demo/1', 'tab', 'one');
  assert.equal(/^[A-Za-z0-9_-]+$/.test(id), true);
  assert.notEqual(tabDomId('a b', 'tab', 'k'), tabDomId('a_b', 'tab', 'k'));
  assert.equal(tabDomId('demo', 'tab', 'one'), 'demo-tab-one');
  const a = tabPanelAttrs('my demo', 'k');
  assert.equal(/\s/.test(a.id + a['aria-labelledby']), false);
});

// Web `left` was already right, so no web story can go red when Tabs stops using the logical offset.
// Check the source instead: Tabs must import and call indicatorPosition for the indicator and must not
// set a physical left/right on it.
test('Tabs.tsx positions the indicator with indicatorPosition and never a physical left', () => {
  const src = readFileSync(new URL('./Tabs.tsx', import.meta.url), 'utf8');
  assert.match(src, /import \{[^}]*\bindicatorPosition\b[^}]*\} from '\.\/tabsLayout'/);
  assert.match(src, /indicatorPosition\(\{x: lay\.x,/);
  const at = src.indexOf('styles.indicator,');
  assert.ok(at > 0, 'indicator style not found');
  const indicator = src.slice(at, src.indexOf('/>', at));
  assert.match(indicator, /indicatorPosition\(/);
  assert.doesNotMatch(indicator, /\bleft\s*:/);
  assert.doesNotMatch(indicator, /\bright\s*:/);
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
