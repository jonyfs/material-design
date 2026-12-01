import test from 'node:test';
import assert from 'node:assert/strict';
import {tabDomId, tabPanelAttrs} from './tabsLayout.ts';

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
