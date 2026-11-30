/** Phases of a page that loads, free of React so they can be unit tested. */

export const DEFAULT_SLOW_AFTER_MS = 8000;

/**
 * 'loading' becomes 'slow' once it has lasted `slowAfterMs`. `error` and `ready` never become slow.
 * A `slowAfterMs` that is not a positive finite number turns the slow phase off.
 */
export function loadPhase(state, elapsedMs, slowAfterMs = DEFAULT_SLOW_AFTER_MS) {
  if (state === 'error') return 'error';
  if (state === 'ready') return 'ready';
  const limit = Number(slowAfterMs);
  if (Number.isFinite(limit) && limit > 0 && elapsedMs >= limit) return 'slow';
  return 'loading';
}

/** Milliseconds until a loading page turns slow, or null when it never will (not loading, or slow is off). */
export function untilSlow(state, elapsedMs, slowAfterMs = DEFAULT_SLOW_AFTER_MS) {
  if (state === 'error' || state === 'ready') return null;
  const limit = Number(slowAfterMs);
  if (!Number.isFinite(limit) || limit <= 0) return null;
  return Math.max(0, limit - elapsedMs);
}

/** What the polite live region says for a phase. English defaults; `labels` overrides each. */
export function loadAnnouncement(phase, labels = {}) {
  switch (phase) {
    case 'loading': return labels.loading ?? 'Loading';
    case 'slow': return labels.slow ?? 'Still loading. This is taking longer than usual.';
    case 'error': return labels.error ?? 'Could not load this page.';
    case 'ready': return labels.ready ?? '';
    default: return '';
  }
}
