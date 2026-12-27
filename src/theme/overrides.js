/** The `shape` and `typescale` overrides of `ThemeProvider`. No imports, so it runs under Node. */

/**
 * `base` with the steps `patch` names replaced; `base` itself without a patch. A step given as `undefined` keeps the
 * base value: `{medium: brand.radius}` with no radius must not square the corners.
 *
 * @template {object} T
 * @param {T} base
 * @param {Partial<T> | undefined} patch
 * @returns {T}
 */
export function overrideShape(base, patch) {
  if (!patch) return base;
  return /** @type {T} */ ({...base, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined))});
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
  for (const [role, style] of Object.entries(patch)) {
    const under = /** @type {Record<string, unknown>} */ (out[role] ?? {});
    const merged = /** @type {Record<string, unknown>} */ ({...under, .../** @type {object} */ (style)});
    /* Key by key, not a filtered copy: a filtered copy would drop the symbol that marks a branded role. */
    for (const key of Object.keys(merged)) {
      if (merged[key] !== undefined) continue;
      if (key in under) merged[key] = under[key];
      else delete merged[key];
    }
    out[role] = merged;
  }
  return /** @type {T} */ (out);
}
