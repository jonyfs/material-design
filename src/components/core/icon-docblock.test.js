import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #295 N1: the "Is the icon face actually available?" docblock describes useFontAvailable, but a later edit
   left it above the `loads` map, so editors attached it to the wrong symbol. */
const src = readFileSync(new URL('./Icon.tsx', import.meta.url), 'utf8');

test('the font-check docblock sits directly above useFontAvailable', () => {
  const at = src.indexOf('Is the icon face actually available?');
  assert.ok(at > 0);
  const end = src.indexOf('*/', at) + 2;
  assert.match(src.slice(end), /^\s*function useFontAvailable\(/);
});
