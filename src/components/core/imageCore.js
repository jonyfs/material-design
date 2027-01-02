// The logic of `Image` that needs no renderer.

/**
 * The platform `source` for a `src`, or null when there is nothing to load.
 * `require()` of a bundled picture is a number on a device and may be an object with a `uri` on the web.
 * @param {string | number | {uri?: unknown} | null | undefined} src
 * @returns {{uri: string} | number | null}
 */
export function imageSource(src) {
  if (typeof src === 'number') return src;
  const uri = typeof src === 'object' ? src?.uri : src;
  return typeof uri === 'string' && uri.trim() ? {uri} : null;
}

/**
 * One named image, or hidden from assistive tech on the web, iOS and Android.
 * @param {string | undefined} label
 * @param {boolean | undefined} decorative
 */
export function imageA11y(label, decorative) {
  return decorative
    ? {'aria-hidden': /** @type {const} */ (true), accessibilityElementsHidden: true, importantForAccessibility: /** @type {const} */ ('no-hide-descendants')}
    : {accessible: true, accessibilityRole: /** @type {const} */ ('image'), accessibilityLabel: label};
}

/**
 * Neither named nor declared decorative, which the types refuse and plain JavaScript does not.
 * @param {string | undefined} label
 * @param {boolean | undefined} decorative
 */
export function imageUnnamed(label, decorative) {
  return !decorative && !label?.trim();
}
