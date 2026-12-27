/* A device has no `document`, so `useModalFocus` moves nothing there: the Calendar moves the screen reader itself. No
   story reaches this path (react-native-web drops custom accessibility actions), so it is checked from the source. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = readFileSync(new URL('./Calendar.tsx', import.meta.url), 'utf8');

test('on a device the folded menu takes screen reader focus when it opens', () => {
  assert.match(src, /moveFocus\(Platform\.OS, foldTitle\.current, screenReader\)/);
});

test('and gives it back to the day when it closes', () => {
  assert.match(src, /moveFocus\(Platform\.OS, menu\.fold\.cell, screenReader\)/);
  assert.match(src, /props\.foldProps\(k, folded, press, \(\) => refs\.current\[k\]/);
});

test('the heading goes away with the menu, which stays mounted to fade out', () => {
  assert.match(src, /Platform\.OS !== 'web' && menu\.open \? \(\s*<Text ref=\{foldTitle\}/);
});
