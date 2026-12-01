/**
 * The range one thumb may take: it stops at the other thumb plus `minGap`, and never leaves the track.
 * One helper for the native `accessibilityValue` and the web `aria-valuemin`/`aria-valuemax`, so the two
 * cannot drift apart.
 */
export function thumbBounds(i: 0 | 1, value: [number, number], min: number, max: number, minGap: number): {min: number; max: number} {
  return i === 0
    ? {min, max: Math.max(min, value[1] - minGap)}
    : {min: Math.min(max, value[0] + minGap), max};
}
