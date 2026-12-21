import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {easings, easing} from './easing.js';

/* The curve implementation React Native ships, as react-native-web's CommonJS build. */
const Easing = createRequire(import.meta.url)('react-native-web/dist/cjs/exports/Easing');

const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());

test('the tuples mirror every easing in tokens/motion.css, and nothing else', () => {
  const css = readFileSync(new URL('../../tokens/motion.css', import.meta.url), 'utf8');
  const fromCss = Object.fromEntries(
    [...css.matchAll(/--md-sys-motion-easing-([\w-]+):cubic-bezier\(([^)]+)\)/g)].map(([, name, pts]) => [camel(name), pts.split(',').map(Number)]),
  );
  assert.equal(Object.keys(fromCss).length, 10);
  assert.deepEqual({...easings}, fromCss);
});

test('easing(name) is the curve: decelerate starts fast, accelerate starts slow, both end on the target', () => {
  const enter = easing('standardDecelerate', Easing);
  const exit = easing('standardAccelerate', Easing);
  assert.ok(enter(0.25) > 0.6, String(enter(0.25)));
  assert.ok(exit(0.25) < 0.15, String(exit(0.25)));
  for (const f of [enter, exit]) {
    assert.equal(f(0), 0);
    assert.equal(f(1), 1);
  }
});

test('an unknown name throws and says which', () => {
  assert.throws(() => easing('bouncy', Easing), /easing: .*bouncy/);
  assert.throws(() => easing('toString', Easing), /toString/);
});
