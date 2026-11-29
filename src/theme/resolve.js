// @ts-check
/**
 * One function from "which scheme, which variant, which contrast" to the role map `useTheme().colors` holds.
 *
 * `ThemeProvider` calls it and so do the tests, so the rules below are exercised without React.
 *
 *   - Variant `tonalSpot`, or no variant, or no seed to generate from: the scheme the caller already chose
 *     (a catalogue scheme, a `scheme` prop, the baseline) goes through exactly the path it always did. A
 *     contrast level above standard re-tones its foregrounds with `contrastAdjust`.
 *   - Any other variant: the scheme is generated from `seed` by the library, with the contrast level handed to
 *     the library's own curves. The catalogue scheme is ignored, since the variant IS the recipe.
 *   - The status roles (success, warning, info) are added to every result. A scheme that already carries them
 *     (the generated catalogue does) keeps its own; otherwise they are derived from the seed, or from the
 *     scheme's primary when no seed is known. Above standard contrast they are re-toned like `error` is.
 */
import {contrastAdjust, SEMANTIC_PLAN} from './contrast.js';
import {generateVariant} from './variants.js';
import {semanticRoles, SEMANTIC_ROLES} from './semantic-roles.js';

/** @typedef {import('./variants.js').Variant} Variant */
/** @typedef {import('./variants.js').Mode} Mode */
/** @typedef {import('./variants.js').Roles} Roles */
/** @typedef {'reduced'|'standard'|'medium'|'high'} ContrastLevel */

/** The M3 baseline seed, used when no theme names one. */
export const BASELINE_SEED = '#6750a4';

/** @type {Record<ContrastLevel, number>} */
export const CONTRAST_LEVEL = {reduced: -1, standard: 0, medium: 0.5, high: 1};

/**
 * @param {{
 *   base: Roles,
 *   mode: Mode,
 *   level?: string,
 *   variant?: Variant|null,
 *   seed?: string|null,
 *   catalogueSeed?: string|null,
 * }} input
 *   `base`: the scheme the caller chose for `mode`. `seed`: an explicit seed. `catalogueSeed`: the named theme's
 *   own seed, used when `seed` is not given.
 * @returns {Roles}
 */
export function resolveColors({base, mode, level = 'standard', variant = null, seed = null, catalogueSeed = null}) {
  const numeric = CONTRAST_LEVEL[/** @type {ContrastLevel} */ (level)] ?? 0;
  const generateFrom = seed || catalogueSeed || null;
  const generate = Boolean(variant && variant !== 'tonalSpot' && generateFrom);

  /** @type {Roles} */
  let colors;
  if (generate) colors = generateVariant(/** @type {string} */ (generateFrom), /** @type {Variant} */ (variant), mode, numeric);
  else if (numeric !== 0 && base.primary) colors = contrastAdjust(base, numeric);
  else colors = base;

  const keepStatic = !seed && SEMANTIC_ROLES.every((k) => typeof base[k] === 'string');
  const status = keepStatic ? Object.fromEntries(SEMANTIC_ROLES.map((k) => [k, base[k]])) : semanticRoles(generateFrom || base.primary || BASELINE_SEED, mode);
  const merged = {...colors, ...status};
  return numeric !== 0 ? contrastAdjust(merged, numeric, SEMANTIC_PLAN) : merged;
}
