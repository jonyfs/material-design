/** Which type-scale role a FittedText uses, free of React so it can be unit tested. */

/** The roles `FittedText` steps through by default, largest first. */
export const DEFAULT_FIT_ROLES = ['displaySmall', 'headlineLarge', 'headlineMedium', 'headlineSmall', 'titleLarge'];

/**
 * The ladder actually in play: `roles` cut after `minRole` (inclusive). An unknown or missing `minRole`
 * keeps the whole list; an empty list falls back to the defaults.
 */
export function fitLadder(roles, minRole) {
  const list = Array.isArray(roles) && roles.length ? roles : DEFAULT_FIT_ROLES;
  const at = minRole ? list.indexOf(minRole) : -1;
  return at >= 0 ? list.slice(0, at + 1) : list.slice();
}

/**
 * The index of the first role whose natural single-line width fits `available`. `widths[i]` is the width
 * of the text set in role `i` (largest first), or undefined while it has not been measured. Returns:
 *   {index, truncate: false}  a role fits;
 *   {index: last, truncate: true}  nothing fits, so the smallest role is used and the text is cut with an
 *                            ellipsis;
 *   null                     not decided yet (no available width, or a width is missing before a fit).
 * `tolerance` absorbs sub-pixel rounding so a text that is exactly as wide as its box is not cut.
 */
export function pickRole(widths, available, tolerance = 0.5) {
  if (!(available > 0) || !widths.length) return null;
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i];
    if (w === undefined || w === null) return null;
    if (w <= available + tolerance) return {index: i, truncate: false};
  }
  return {index: widths.length - 1, truncate: true};
}
