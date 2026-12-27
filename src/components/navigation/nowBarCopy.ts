/** Wording helpers of `NowBar`, free of React so they can be unit tested. */

/** Whole minutes since a start (an ISO datetime or epoch ms). 0 for a start in the future, null when there is no usable start. */
export function minutesSince(since: string | number | undefined, now: number): number | null {
  if (since === undefined) return null;
  const start = typeof since === 'number' ? since : Date.parse(since);
  return Number.isFinite(start) && Number.isFinite(now) ? Math.max(0, Math.floor((now - start) / 60_000)) : null;
}

/** "Now, Alex, 16 min": the parts that are drawn, in the same order. */
export const nowBarName = (...parts: (string | null | undefined)[]): string => parts.filter(Boolean).join(', ');
