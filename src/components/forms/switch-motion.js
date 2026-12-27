/**
 * Thumb geometry of the Switch, kept free of React so a node test can check it. The springs and the
 * reduced-motion rule are `useMotionValue`'s.
 */

/** Resting thumb size as `[off, on]`. With icons the off thumb is 24dp too, so that the 16dp icon fits (M3 with-icon handle). */
export function restSizes(icons = false) {
  return icons ? [24, 24] : [16, 24];
}
/** M3: the thumb is 28dp while pressed, whatever its resting size. */
export const PRESSED_SIZE = 28;
/** Thumb box (28dp), centre at off (14) and the travel to on (20): the Switch and the tests both read these. */
export const THUMB = {box: 28, offCentre: 14, travel: 20};

/** Thumb diameter for progress `p` (0 off, 1 on) and press `q` (0 up, 1 down), with or without `icons`. */
export function thumbSizeAt(p, q, icons = false) {
  const [off, on] = restSizes(icons);
  const rest = off + (on - off) * p;
  return rest + (PRESSED_SIZE - rest) * q;
}

/**
 * The thumb is a fixed 28dp box at the track's start edge, moved with `translateX` and resized with
 * `scale` (both transform, not layout). Returns the translation and scale for progress `p` and press `q`.
 * Centre runs 14 (off) to 34 (on), so the box moves 20dp; the scale is the thumb size over 28.
 */
export function thumbGeometry(p, q, icons = false) {
  return {x: THUMB.travel * p, scale: thumbSizeAt(p, q, icons) / PRESSED_SIZE};
}
