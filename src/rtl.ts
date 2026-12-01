/**
 * Reading text direction from a DOM element, shared by every component whose arrow keys depend on it.
 *
 * `I18nManager.isRTL` is only the React Native flag. On the web a page can be right to left through a
 * `dir` attribute or CSS with the flag off, and the WAI-ARIA patterns still mirror the arrows there. The
 * computed `direction` of the element is exact wherever it was set (`dir`, CSS, a mirrored ancestor).
 * Where there is no DOM (native, server rendering) the caller's flag decides.
 *
 * The element is recognised by its shape and read through its OWN window, not through `instanceof Element`
 * and the global `getComputedStyle`: an element from another realm (an iframe, a popup window) fails
 * `instanceof` against this realm's `Element`, and would silently fall back to the flag.
 */

/** An element-shaped value: a node of type 1 (ELEMENT_NODE). Duck-typed so it also holds across realms. */
function isElement(el: unknown): el is Element {
  return typeof el === 'object' && el !== null && 'nodeType' in el && el.nodeType === 1;
}

/** The computed `direction` of `el` when it can be read, otherwise undefined (not an Element, no window, unknown value). */
export function elementDirection(el: unknown): 'rtl' | 'ltr' | undefined {
  if (!isElement(el)) return undefined;
  const win = el.ownerDocument?.defaultView;
  if (!win || typeof win.getComputedStyle !== 'function') return undefined;
  const d = win.getComputedStyle(el).direction;
  return d === 'rtl' || d === 'ltr' ? d : undefined;
}

/** True when `el` reads right to left, false when left to right, and `flag` when its direction is unknown. */
export function isRtlElement(el: unknown, flag: boolean): boolean {
  const d = elementDirection(el);
  return d === undefined ? flag : d === 'rtl';
}
