import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {announce, createAnnouncer, moveFocus, textOf} from './screenReader.js';

const fakeInfo = () => {
  const calls = [];
  return {
    calls,
    announceForAccessibility: (t) => calls.push(['announce', t]),
    setAccessibilityFocus: (tag) => calls.push(['focus', tag]),
  };
};

test('announce: iOS speaks the text through AccessibilityInfo (it has no live regions)', () => {
  const info = fakeInfo();
  assert.equal(announce('ios', 'Page 3 of 20', info), true);
  assert.deepEqual(info.calls, [['announce', 'Page 3 of 20']]);
});

test('announce: web and Android leave it to the live region, so nothing is said twice', () => {
  for (const os of ['web', 'android']) {
    const info = fakeInfo();
    assert.equal(announce(os, 'Page 3 of 20', info), false);
    assert.deepEqual(info.calls, []);
  }
});

test('announce: empty text says nothing', () => {
  const info = fakeInfo();
  assert.equal(announce('ios', '', info), false);
  assert.deepEqual(info.calls, []);
});

test('moveFocus: web moves DOM focus and never calls the native API', () => {
  const info = fakeInfo();
  let focused = 0;
  moveFocus('web', {focus: () => { focused++; }}, {...info, findNodeHandle: () => 7});
  assert.equal(focused, 1);
  assert.deepEqual(info.calls, []);
});

test('moveFocus: native moves screen-reader focus to the node handle', () => {
  for (const os of ['ios', 'android']) {
    const info = fakeInfo();
    let focused = 0;
    const node = {focus: () => { focused++; }};
    moveFocus(os, node, {...info, findNodeHandle: (n) => (n === node ? 42 : null)});
    assert.deepEqual(info.calls, [['focus', 42]]);
    assert.equal(focused, 0);
  }
});

test('moveFocus: no node, or no handle, does nothing', () => {
  const info = fakeInfo();
  moveFocus('ios', null, {...info, findNodeHandle: () => 1});
  moveFocus('ios', {}, {...info, findNodeHandle: () => null});
  assert.deepEqual(info.calls, []);
});

/* Feeds the announcer the text of each render, the way useAnnounce does, and returns what was spoken. */
const spoken = (texts, onMount, os = 'ios') => {
  const info = fakeInfo();
  const say = createAnnouncer(onMount);
  for (const t of texts) say(os, t, info);
  return info.calls.map(([, t]) => t);
};

test('createAnnouncer: silent on mount by default, then speaks each change once', () => {
  assert.deepEqual(spoken(['Page 1', 'Page 1', 'Page 2', 'Page 2'], false), ['Page 2']);
});

test('createAnnouncer: with onMount the first text is spoken, once, even when the effect runs twice (StrictMode)', () => {
  assert.deepEqual(spoken(['Saved', 'Saved'], true), ['Saved']);
  assert.deepEqual(spoken(['Page 1', 'Page 1'], false), []);
});

test('createAnnouncer: the same text is spoken again once it has been cleared', () => {
  assert.deepEqual(spoken(['', 'Saved', '', 'Saved'], true), ['Saved', 'Saved']);
  assert.deepEqual(spoken(['', 'Required', '', 'Required'], false), ['Required', 'Required']);
});

test('createAnnouncer: Android and web stay with the live region, also on mount', () => {
  for (const os of ['android', 'web']) assert.deepEqual(spoken(['Saved', 'Deleted'], true, os), []);
});

const h = React.createElement;
const Label = ({children}) => children;
const Unknown = () => 'rendered by the component';

test('textOf: strings, numbers and what JSX makes of them', () => {
  assert.equal(textOf('Saved'), 'Saved');
  assert.equal(textOf(['Deleted ', 3, ' files', null, false]), 'Deleted 3 files');
  assert.equal(textOf(undefined), '');
});

test('textOf: reads through fragments and the text components it is given', () => {
  assert.equal(textOf(h(Label, null, 'Moved to ', h(Label, null, 'Work')), [Label]), 'Moved to Work');
  assert.equal(textOf(h(React.Fragment, null, 'Saved'), [Label]), 'Saved');
});

test('textOf: anything it cannot read makes the whole text empty, never half a sentence', () => {
  assert.equal(textOf(['Deleted ', h(Unknown, {key: 'n'}), ' files'], [Label]), '');
  assert.equal(textOf(h(Label, null, 'Saved')), '');
});
