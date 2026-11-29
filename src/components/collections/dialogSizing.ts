/** Pure sizing for Dialog, kept free of React so it can be unit tested. */

/** Share of the window the dialog surface may use before its body scrolls. */
export const DIALOG_VIEWPORT_SHARE = 0.9;
/** Floor so the cap can never squeeze the surface below a headline, a line of body and an action row. */
export const DIALOG_MIN_MAX_HEIGHT = 280;

/**
 * Max surface height from the window height. Relative to the viewport, not the parent: a percentage of
 * an auto-height or small container collapses the surface to the container (560x48 for a 48px parent).
 */
export function dialogMaxHeight(windowHeight: number): number {
  const h = Number.isFinite(windowHeight) ? windowHeight : 0;
  return Math.max(DIALOG_MIN_MAX_HEIGHT, Math.round(h * DIALOG_VIEWPORT_SHARE));
}
