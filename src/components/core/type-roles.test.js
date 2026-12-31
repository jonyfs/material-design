import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import tokens from '../../theme/tokens.js';

/* The docs declare the roles of `Type` by hand, so this keeps them in step with the tokens (#474). */
const dts = readFileSync(new URL('../../../docs/components/Type/Type.d.ts', import.meta.url), 'utf8');
const union = (name) => {
  const body = new RegExp(`export type ${name} =([^;]+);`).exec(dts)?.[1] ?? '';
  return [...body.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
};

test('the documented variants are the typescale roles', () => {
  assert.deepEqual(union('TypeVariant'), Object.keys(tokens.typescale).sort());
});

test('the documented colors are the scheme roles', () => {
  assert.deepEqual(union('TypeColorRole'), Object.keys(tokens.palette.light).sort());
});
