/**
 * The platform-free part of `useParentBackground`, kept apart from `a11y.ts` so it runs under
 * `node --test` (that file imports `react-native`).
 */

/**
 * `css` when it is an opaque colour string, else `null`. Keywords such as `transparent`, an alpha
 * below 1 and anything that is not `rgb()` / `rgba()` all mean "keep looking up the tree".
 * @param {string | null | undefined} css a computed `background-color`
 * @returns {string | null}
 */
export function opaqueColor(css) {
  const m = /rgba?\(([^)]+)\)/.exec(css || '');
  if (!m) return null;
  const parts = m[1].split(',').map((x) => parseFloat(x));
  if (parts.length === 4 && parts[3] < 1) return null;
  return css;
}

/**
 * What the hook returns: the background read from an ancestor, else the caller's `fallback`, else the
 * theme `surface`. Never undefined, so a label notch always has a colour to paint.
 * @param {string | null | undefined} found
 * @param {string | undefined} fallback
 * @param {string} surface
 * @returns {string}
 */
export function pickParentBackground(found, fallback, surface) {
  return found || fallback || surface;
}
