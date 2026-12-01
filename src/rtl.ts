/**
 * Reading text direction from a DOM element, shared by every component whose arrow keys depend on it.
 *
 * `I18nManager.isRTL` is only the React Native flag. On the web a page can be right to left through a
 * `dir` attribute or CSS with the flag off, and the WAI-ARIA patterns still mirror the arrows there. The
 * computed `direction` of the element is exact wherever it was set (`dir`, CSS, a mirrored ancestor).
 * Where there is no DOM (native, server rendering) the caller's flag decides.
 */

/** The computed `direction` of `el` when it can be read, otherwise undefined (not an Element, no DOM, unknown value). */
export function elementDirection(el: unknown): 'rtl' | 'ltr' | undefined {
  if (typeof getComputedStyle !== 'function' || typeof Element === 'undefined' || !(el instanceof Element)) return undefined;
  const d = getComputedStyle(el).direction;
  return d === 'rtl' || d === 'ltr' ? d : undefined;
}

/** True when `el` reads right to left, false when left to right, and `flag` when its direction is unknown. */
export function isRtlElement(el: unknown, flag: boolean): boolean {
  const d = elementDirection(el);
  return d === undefined ? flag : d === 'rtl';
}
