/** Pure scroll-collapse maths for the flexible top app bars, free of React so it can be unit tested. */

export const FLEXIBLE_HEIGHTS = {
  medium: {expanded: 112, collapsed: 64},
  large: {expanded: 152, collapsed: 64},
};

/** How far the bar has collapsed, 0 (fully expanded) to 1 (fully collapsed). Overscroll and bad input read as 0. */
export function collapseFraction(offset, range) {
  const o = Number.isFinite(offset) ? offset : 0;
  if (o <= 0) return 0;
  if (!(range > 0)) return 1;
  return Math.min(1, o / range);
}

/** Bar height for a variant at a collapse fraction. */
export function barHeight(variant, fraction) {
  const {expanded, collapsed} = FLEXIBLE_HEIGHTS[variant] || FLEXIBLE_HEIGHTS.large;
  return expanded + (collapsed - expanded) * Math.max(0, Math.min(1, fraction));
}

/* The two titles cross-fade across the middle of the collapse and never overlap: the expanded title is
   gone by 50% and the collapsed one only appears after it, so a screen reader and the eye see one title. */
export function expandedTitleOpacity(fraction) {
  return fraction >= 0.5 ? 0 : 1 - fraction * 2;
}
/** Which title assistive technology sees: always exactly one, switching at the midpoint (complementary thresholds). */
export function exposedTitle(fraction) {
  return fraction >= 0.5 ? 'collapsed' : 'expanded';
}
export function collapsedTitleOpacity(fraction) {
  return fraction <= 0.5 ? 0 : (fraction - 0.5) * 2;
}
