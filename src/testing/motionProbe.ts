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
 * motion must. `names` is configurable (default `loop`, `spring`, `timing`); `calls.requestAnimationFrame`
 * counts frame requests too, so a hand-rolled frame loop cannot escape the probe. The frame count is global to
 * the window (React, the scheduler and other components request frames too), so compare it before and after, and
 * call `restore()` in the reverse order of the probes you started so each puts back what it replaced.
 */
export function countAnimated(
  animated: any,
  names: string[] = ['loop', 'spring', 'timing'],
  host: {requestAnimationFrame?: (cb: (t: number) => void) => number} | undefined = typeof window === 'undefined' ? undefined : window,
) {
  const calls: Record<string, number> = {requestAnimationFrame: 0};
  const originals: Record<string, any> = {};
  for (const n of names) {
    originals[n] = animated[n];
    calls[n] = 0;
    animated[n] = (...args: unknown[]) => { calls[n] += 1; return originals[n](...args); };
  }
  /* A component can also loop by hand: a `requestAnimationFrame` that asks for the next frame. Each request
     counts, so a loop that dodges `Animated` still shows up as `calls.requestAnimationFrame` growing. */
  const raf = host?.requestAnimationFrame;
  if (host && raf) {
    host.requestAnimationFrame = (cb: (t: number) => void) => { calls.requestAnimationFrame += 1; return raf.call(host, cb); };
  }
  return {
    calls,
    restore: () => {
      for (const n of names) animated[n] = originals[n];
      if (host && raf) host.requestAnimationFrame = raf;
    },
  };
}
