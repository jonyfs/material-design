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

/**
 * True when a blur takes focus out of a roving group: `next` (the blur's relatedTarget) is missing or is
 * none of the group's items nor inside one. React Native gives no relatedTarget, so there every blur counts
 * as leaving; the next item's own focus handler sets the index again straight after.
 * @param {any} next
 * @param {any[]} items
 */
export function focusLeftGroup(next, items) {
  if (!next) return true;
  return !items.some((el) => el && (el === next || (typeof el.contains === 'function' && el.contains(next))));
}

/**
 * The index that holds a roving group's tab stop: the last focused item, else `active`, else the first item. A disabled
 * item never holds it (it may have become disabled while focused); with none enabled the index only stays in range.
 * @param {number} focused the last focused index, or -1
 * @param {number} active
 * @param {number} count
 * @param {((i: number) => boolean) | undefined} isDisabled
 * @returns {number}
 */
export function rovingStop(focused, active, count, isDisabled) {
  const ok = (i) => i >= 0 && i < count && !isDisabled?.(i);
  if (ok(focused)) return focused;
  const wanted = Math.max(0, Math.min(count - 1, active));
  if (ok(wanted)) return wanted;
  for (let i = 0; i < count; i++) if (ok(i)) return i;
  return wanted;
}
