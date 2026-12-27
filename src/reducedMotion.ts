/**
 * The reduced-motion preference as a tiny store, free of React and React Native so it can be unit
 * tested. `useReducedMotion` in `a11y.ts` is the only consumer; components never read `matchMedia`.
 */
export const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** The slice of `window` the store reads. */
export type MediaHost = {
  matchMedia?: (q: string) => {
    matches: boolean;
    addEventListener: (t: 'change', f: () => void) => void;
    removeEventListener: (t: 'change', f: () => void) => void;
  };
};

/** The slice of React Native's `AccessibilityInfo` the store reads. */
export type A11yHost = {
  isReduceMotionEnabled?: () => Promise<boolean>;
  addEventListener?: (t: 'reduceMotionChanged', f: (on: boolean) => void) => {remove?: () => void} | undefined;
};

/**
 * `forced` is `globalThis.__mdReducedMotion`: when set it wins either way. `fallback` answers for a host without
 * `matchMedia`.
 */
export function readReduced(host: MediaHost | undefined, forced?: unknown, fallback = false): boolean {
  if (forced != null) return !!forced;
  if (host && typeof host.matchMedia === 'function') return host.matchMedia(REDUCED_QUERY).matches;
  return fallback;
}

/** Subscribes to live changes of the media query. Returns null when the host has no `matchMedia`. */
export function subscribeReduced(host: MediaHost | undefined, onChange: () => void): (() => void) | null {
  if (!host || typeof host.matchMedia !== 'function') return null;
  const mq = host.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/**
 * The preference as a `useSyncExternalStore` store. On the web it is the media query. Without `matchMedia`
 * (device) `AccessibilityInfo` answers asynchronously, so the last answer is kept for `getSnapshot`; every
 * subscription asks again, and a change event beats an answer that arrives after it.
 */
export function createReducedStore(
  host: () => MediaHost | undefined,
  forced: () => unknown,
  info: () => A11yHost | undefined,
) {
  let device = false;
  return {
    getSnapshot: (): boolean => readReduced(host(), forced(), device),
    subscribe(onChange: () => void): () => void {
      const off = subscribeReduced(host(), onChange);
      if (off) return off;
      let stale = false;
      const answer = (on: boolean) => {
        device = on;
        onChange();
      };
      const sub = info()?.addEventListener?.('reduceMotionChanged', (on) => {
        stale = true;
        answer(on);
      });
      info()?.isReduceMotionEnabled?.().then(
        (on) => { if (!stale) answer(on); },
        () => {},
      );
      return () => {
        stale = true;
        sub?.remove?.();
      };
    },
  };
}

/**
 * Applies the Storybook motion toolbar to `target` (`globalThis`). Reduced sets `__mdReducedMotion` to true;
 * full motion leaves it unset so the OS preference still decides. Returns a cleanup that unsets it.
 */
export function forceReduced(target: {__mdReducedMotion?: unknown}, reduced: boolean): () => void {
  if (reduced) target.__mdReducedMotion = true;
  else delete target.__mdReducedMotion;
  return () => {
    delete target.__mdReducedMotion;
  };
}

/**
 * Moves an `Animated.Value` to `to`. Reduced: the value jumps and `build` is never called, so no
 * animation runs. Otherwise `build()` makes the animation and it starts.
 */
export function moveTo(
  value: {setValue: (v: number) => void},
  to: number,
  reduced: boolean,
  build: () => {start: () => void},
): void {
  if (reduced) value.setValue(to);
  else build().start();
}
