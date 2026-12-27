/**
 * Thumb geometry and off-icon colour of the Switch, kept free of React so a node test can check them. The springs and the
 * reduced-motion rule are `useMotionValue`'s.
 */
import {contrastRatio} from '../stateLayer-core.js';

/**
 * The off icon, on an `outline` thumb: M3's `surfaceContainerHighest` where it reaches 3:1 (WCAG 1.4.11), as it does at
 * standard contrast and above. At reduced contrast the two are about 1:1 in some schemes, so the first role that reads.
 */
export function offIconColor(colors) {
  const roles = [colors.surfaceContainerHighest, colors.onSurface, colors.inverseSurface].filter(Boolean);
  const on = (c) => contrastRatio(c, colors.outline);
  return roles.find((c) => on(c) >= 3) ?? roles.reduce((best, c) => (on(c) > on(best) ? c : best));
}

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
