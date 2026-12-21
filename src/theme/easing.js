// @ts-check
/**
 * The M3 easing curves as bezier tuples, a hand-written mirror of `tokens/motion.css` (the test compares the two).
 * They live here because `tokens.js` is vendored and has springs and durations but no easing, and an
 * `Animated.timing` with no `easing` runs on React Native's default ease-in-out.
 *
 * Something that arrives decelerates, something that leaves accelerates.
 *
 * @typedef {readonly [number, number, number, number]} Bezier
 */
export const easings = Object.freeze({
  linear: /** @type {Bezier} */ ([0, 0, 1, 1]),
  standard: /** @type {Bezier} */ ([0.2, 0, 0, 1]),
  standardAccelerate: /** @type {Bezier} */ ([0.3, 0, 1, 1]),
  standardDecelerate: /** @type {Bezier} */ ([0, 0, 0, 1]),
  emphasized: /** @type {Bezier} */ ([0.2, 0, 0, 1]),
  emphasizedAccelerate: /** @type {Bezier} */ ([0.3, 0, 0.8, 0.15]),
  emphasizedDecelerate: /** @type {Bezier} */ ([0.05, 0.7, 0.1, 1]),
  legacy: /** @type {Bezier} */ ([0.4, 0, 0.2, 1]),
  legacyAccelerate: /** @type {Bezier} */ ([0.4, 0, 1, 1]),
  legacyDecelerate: /** @type {Bezier} */ ([0, 0, 0.2, 1]),
});

/** @typedef {keyof typeof easings} EasingName */

/**
 * The curve as a function for `Animated.timing({easing})`. `Easing` is React Native's, passed in from the
 * `src/rn` seam so this file stays free of React Native and a node test can load it. Call it once at module scope:
 *
 *     const ENTER = easing('standardDecelerate', Easing);
 *
 * @param {EasingName} name
 * @param {{bezier: (x1: number, y1: number, x2: number, y2: number) => (t: number) => number}} Easing
 * @returns {(t: number) => number}
 */
export function easing(name, Easing) {
  if (!Object.hasOwn(easings, name)) {
    throw new RangeError(`easing: expected one of ${Object.keys(easings).join(', ')}, got ${String(name)}`);
  }
  return Easing.bezier(...easings[name]);
}
