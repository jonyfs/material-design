import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shape} from './tokens.js';

const css = readFileSync(new URL('../../tokens.css', import.meta.url), 'utf8');
const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

test('shape carries every corner step of tokens.css, including the Expressive 20, 32 and 48', () => {
  const steps = {...shape};
  assert.equal(steps.largeIncreased, 20);
  assert.equal(steps.extraLargeIncreased, 32);
  assert.equal(steps.extraExtraLarge, 48);
  for (const [k, v] of Object.entries(steps)) {
    if (k === 'full') continue; // 9999 stands in for the CSS 'infinity'
    const m = css.match(new RegExp(`--md-sys-shape-corner-${kebab(k)}:\\s*(\\d+)px`));
    assert.ok(m, `tokens.css has no corner step for ${k}`);
    assert.equal(Number(m[1]), v, k);
  }
});
