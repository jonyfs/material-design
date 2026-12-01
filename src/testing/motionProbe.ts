/**
 * Helpers for stories that prove a reduced-motion branch. A reduced story must assert something that
 * is false under full motion, so each helper samples live state at two instants and the caller
 * compares them: equal under reduced motion, different under full motion.
 */
export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Reads `read()` now and again `gap` ms later (default 200). */
export async function sampleApart<T>(read: () => T, gap = 200): Promise<[T, T]> {
  const first = read();
  await wait(gap);
  return [first, read()];
}

/**
 * Why a story cannot sample `Animated` over time: under Vitest `process.env.NODE_ENV` is `test`, so
 * react-native-web swaps `Animated` for its mock, where `timing` and `spring` jump to the end value and
 * `loop().start()` does nothing. A time-sampled control would pass or fail for the wrong reason. Instead
 * this wraps the real entry points and counts calls: a reduced branch must never start one, and full
 * motion must. Components that animate with `requestAnimationFrame` are sampled over time instead.
 */
export function countAnimated(animated: any, names: string[]) {
  const calls: Record<string, number> = {};
  const originals: Record<string, any> = {};
  for (const n of names) {
    originals[n] = animated[n];
    calls[n] = 0;
    animated[n] = (...args: unknown[]) => { calls[n] += 1; return originals[n](...args); };
  }
  return {calls, restore: () => { for (const n of names) animated[n] = originals[n]; }};
}
