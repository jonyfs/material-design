/** Keywords CSS reads as a generic family. Quoted, they would name a font instead. */
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|math|emoji|fangsong|ui-serif|ui-sans-serif|ui-monospace|ui-rounded)$/i;

/**
 * A web `font-family` value from a theme's face. Each name is quoted: unquoted, a word that starts with a digit
 * ("Source Sans 3") makes the browser drop the whole declaration. Quoted names, generic keywords and functions such as
 * `var()` stay as written, and `fallback` is added when the list does not already end in a generic.
 *
 * @param {string | undefined} family one name or a comma-separated list
 * @param {string} fallback a generic family, or a list that ends in one
 * @returns {string}
 */
export function webFontStack(family, fallback) {
  const names = (family ?? '').split(',').map((n) => n.trim()).filter(Boolean);
  const quoted = names.map((n) => (/^["']/.test(n) || n.includes('(') || GENERIC.test(n) ? n : `"${n}"`));
  return (GENERIC.test(names[names.length - 1] ?? '') ? quoted : [...quoted, fallback]).join(', ');
}
