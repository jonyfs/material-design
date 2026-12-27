import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

/* The helper is bundled by Storybook, so it imports its neighbour without an extension; Node needs one. */
registerHooks({
  resolve: (specifier, context, next) => next(specifier === './onCutShort' ? './onCutShort.ts' : specifier, context),
});
const {holdSprings} = await import('./holdSprings.ts');

/** The part of `Animated.Value` the helper uses. */
function fakeValue() {
  let n = 0;
  return {__getValue: () => n, setValue: (next) => { n = next; }, stopAnimation() {}};
}

/** A spring on `value`, with every end it reports collected in `ends`. */
function springOn(animated, value, toValue, ends) {
  animated.spring(value, {toValue}).start(({finished}) => ends.push(finished));
}

test('a held spring replaced by another ends cut short, once, as a real one does', () => {
  const animated = {spring: () => {}};
  const probe = holdSprings(animated);
  const value = fakeValue();
  const first = [], second = [];
  springOn(animated, value, 1, first);
  springOn(animated, value, 2, second);
  assert.deepEqual(first, [false]);
  probe.release();
  assert.deepEqual(first, [false]);
  assert.deepEqual(second, [true]);
});

test('a spring that has landed reports no second end when another replaces it or all are released', () => {
  const animated = {spring: () => {}};
  const probe = holdSprings(animated, 1);
  const value = fakeValue();
  const first = [];
  springOn(animated, value, 1, first);
  springOn(animated, value, 2, []);
  probe.release();
  assert.deepEqual(first, [true]);
});
