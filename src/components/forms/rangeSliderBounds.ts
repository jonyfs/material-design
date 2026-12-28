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

/**
 * The native `hitSlop` of the track: `reach` past each end for the thumbs, and the vertical slop all on top. The track is
 * the root's last child, so the space above it is inside the root and the space below it is not; React Native does not
 * promise touches outside a parent's bounds, and on top the reach works either way.
 */
export function trackHitSlop(reach: number, slop: {top: number; bottom: number} | undefined): {left: number; right: number; top: number; bottom: number} {
  return {left: reach, right: reach, top: slop ? slop.top + slop.bottom : 0, bottom: 0};
}
