/** M3 disabled content opacity: a disabled card is drawn at 38% and stops emitting light. */
export const DISABLED_OPACITY = 0.38;
const GLOW_OPACITY = 0.55;

/**
 * Opacity and glow strength of a NeonCard. `disabled` applies only to an interactive card, the only
 * kind that reads the prop.
 *
 * @param {{interactive?: boolean, disabled?: boolean}} state
 * @returns {{opacity: number, shadowOpacity: number}}
 */
export function neonState({interactive = false, disabled = false} = {}) {
  return interactive && disabled
    ? {opacity: DISABLED_OPACITY, shadowOpacity: 0}
    : {opacity: 1, shadowOpacity: GLOW_OPACITY};
}
