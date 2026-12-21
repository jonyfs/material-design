import {snaps} from './motionPolicy.js';

/**
 * Enter and exit times of an overlay (dialog, sheet, snackbar, tooltip), from the theme's `motion` tokens.
 * M3 enters slower than it leaves: the surface arrives with attention (medium2) and leaves quickly (short4).
 * They time the fade, which reduced motion keeps, so they do not depend on it. See `overlayTravel`.
 */
export function overlayDurations({duration}, kind = 'surface') {
  // A tooltip is a hint, not a surface: it answers hover, so it is faster than a dialog or a sheet.
  if (kind === 'hint') return {enter: duration.short3, exit: duration.short2};
  return {enter: duration.medium2, exit: duration.short4};
}

/** How far an overlay rises or slides while it fades: `px`, or nothing under reduced motion. */
export function overlayTravel(px, reduced) {
  return snaps('spatial', reduced) ? 0 : px;
}
