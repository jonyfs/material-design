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

/**
 * The steps the bar renders for. Between two of them only the height and the opacities change, and those follow the
 * scroll without a render. `expanded` and `collapsing` split at the title swap; `collapsed` takes the scrolled tint.
 */
export function collapseStage(fraction) {
  if (fraction >= 1) return 'collapsed';
  return exposedTitle(fraction) === 'expanded' ? 'expanded' : 'collapsing';
}

/** The functions above as `Animated` interpolations over the scroll offset in dp, all clamped. */
export function collapseTracks(variant) {
  const {expanded, collapsed} = FLEXIBLE_HEIGHTS[variant] || FLEXIBLE_HEIGHTS.large;
  const range = expanded - collapsed;
  const track = (inputRange, outputRange) => ({inputRange, outputRange, extrapolate: 'clamp'});
  return {
    height: track([0, range], [expanded, collapsed]),
    expandedOpacity: track([0, range / 2], [1, 0]),
    collapsedOpacity: track([range / 2, range], [0, 1]),
  };
}
