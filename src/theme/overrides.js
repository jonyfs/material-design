/** The `shape` and `typescale` overrides of `ThemeProvider`. No imports, so it runs under Node. */

/**
 * `base` with the steps `patch` names replaced; `base` itself without a patch.
 *
 * @template {object} T
 * @param {T} base
 * @param {Partial<T> | undefined} patch
 * @returns {T}
 */
export function overrideShape(base, patch) {
  return patch ? {...base, ...patch} : base;
}

/**
 * `base` with each role of `patch` merged into the same role, so `{titleLarge: {fontFamily}}` keeps the size and line
 * height. Spread copies the symbol `typeface.js` marks a branded role with, so a role copied from `useTheme()` is still
 * recognised. `base` itself without a patch.
 *
 * @template {object} T
 * @param {T} base
 * @param {Partial<Record<keyof T, object>> | undefined} patch
 * @returns {T}
 */
export function overrideTypescale(base, patch) {
  if (!patch) return base;
  const out = /** @type {Record<string, object>} */ ({...base});
  for (const [role, style] of Object.entries(patch)) out[role] = {...out[role], .../** @type {object} */ (style)};
  return /** @type {T} */ (out);
}
