import {motion} from '../theme/tokens.js';

/**
 * Enter and exit times of an overlay (dialog, sheet, snackbar, tooltip), from the motion duration tokens.
 * M3 enters slower than it leaves: the surface arrives with attention (medium2) and leaves quickly (short4).
 * Reduced motion collapses both to 0, which the hook reads as "swap, do not animate".
 */
export function overlayDurations(reduced, kind = 'surface') {
  if (reduced) return {enter: 0, exit: 0};
  // A tooltip is a hint, not a surface: it answers hover, so it is faster than a dialog or a sheet.
  if (kind === 'hint') return {enter: motion.duration.short3, exit: motion.duration.short2};
  return {enter: motion.duration.medium2, exit: motion.duration.short4};
}
