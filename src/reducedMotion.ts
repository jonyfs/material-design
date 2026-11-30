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

/** `forced` is `globalThis.__mdReducedMotion`: when set it wins either way. */
export function readReduced(host: MediaHost | undefined, forced?: unknown): boolean {
  if (forced != null) return !!forced;
  if (host && typeof host.matchMedia === 'function') return host.matchMedia(REDUCED_QUERY).matches;
  return false;
}

/** Subscribes to live changes of the media query. Returns null when the host has no `matchMedia`. */
export function subscribeReduced(host: MediaHost | undefined, onChange: () => void): (() => void) | null {
  if (!host || typeof host.matchMedia !== 'function') return null;
  const mq = host.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
