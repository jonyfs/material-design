// @ts-check
/**
 * Seed normalisation and one-time warnings. No dependencies, so the default theme path can use it without pulling in the
 * variant engine.
 */

/**
 * Turns whatever a caller passed as a seed into `#rrggbb` (lower case), or null when it is not a colour.
 *
 * Accepted: `#rgb`, `rgb`, `#rrggbb`, `rrggbb`, any case, surrounding whitespace. An 8-digit `#rrggbbaa` (or 4-digit
 * `#rgba`) is accepted and its alpha is DROPPED: a seed only carries hue and chroma, and a half-transparent seed is
 * still the same colour. Names (`red`), numbers, null, undefined and empty strings are not colours here.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeSeed(value) {
  if (typeof value !== 'string') return null;
  let s = value.trim();
  if (s.startsWith('#')) s = s.slice(1);
  if (!/^[0-9a-fA-F]+$/.test(s)) return null;
  if (s.length === 3 || s.length === 4) s = [...s.slice(0, 3)].map((c) => c + c).join('');
  else if (s.length === 8) s = s.slice(0, 6);
  else if (s.length !== 6) return null;
  return '#' + s.toLowerCase();
}

/** @type {Set<string>} */
const warned = new Set();

/**
 * `console.warn` once per distinct message, in development builds only. Never throws.
 * @param {string} message
 */
export function warnOnce(message) {
  if (warned.has(message)) return;
  warned.add(message);
  try {
    const dev = typeof process === 'undefined' || process.env?.NODE_ENV !== 'production';
    if (dev && typeof console !== 'undefined') console.warn(`[theme] ${message}`);
  } catch {
    /* a warning must never break rendering */
  }
}

/** For tests: forget which warnings were already shown. */
export function resetWarnings() {
  warned.clear();
}
