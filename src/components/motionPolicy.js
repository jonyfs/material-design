/**
 * The one reduced-motion rule, the same on every platform. Spatial motion (translate, scale, size, shape) travels
 * a distance, so under reduced motion it snaps. Effects (opacity, colour) travel none, so they keep their timing.
 * `useMotionValue` and `useOverlayMotion` both decide with this.
 */
export function snaps(kind, reduced) {
  return reduced && kind === 'spatial';
}
