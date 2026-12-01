// @ts-check
/**
 * One function from "which scheme, which variant, which contrast" to the role map `useTheme().colors` holds.
 *
 * `ThemeProvider` calls it and so do the tests, so the rules below are exercised without React.
 *
 *   - Variant `tonalSpot`, or no variant, or no usable seed: the scheme the caller already chose (a catalogue scheme,
 *     a `scheme` prop, the baseline) goes through exactly the path it always did. A contrast level above standard
 *     re-tones its foregrounds with `contrastAdjust`.
 *   - Any other variant: the scheme is generated from the seed by the vendored library, with the contrast level handed
 *     to the library's own curves. The catalogue scheme is ignored, since the variant IS the recipe.
 *   - The status roles (success, warning, info) are added to every result. A scheme that already carries them (the
 *     generated catalogue does) keeps its own; otherwise they are derived from the seed, or from the scheme's primary.
 *
 * It never throws. A bad variant or seed is reported once with `console.warn` (development only) and the default
 * scheme is returned, because this runs inside a render and a throw there unmounts the app.
 *
 * The engine (the vendored library) is NOT imported here. It is registered with `registerVariantEngine`, normally by
 * `loadVariantEngine()`, which `import()`s it on demand. Until it is ready, a request that needs it gets the default
 * scheme, and `needsEngine` tells the caller to load it and render again.
 */
import {contrastAdjust, SEMANTIC_PLAN} from './contrast.js';
import {SEMANTIC_ROLES} from './semantic-role-names.js';
import {VARIANTS} from './variant-names.js';
import {normalizeSeed, warnOnce} from './seed.js';

/** @typedef {import('./variant-names.js').Variant} Variant */
/** @typedef {import('./variant-names.js').Mode} Mode */
/** @typedef {import('./variant-names.js').Roles} Roles */
/** @typedef {'reduced'|'standard'|'medium'|'high'} ContrastLevel */
/** @typedef {{generateVariant: (seed: string, variant: Variant, mode: Mode, level?: number) => Roles, semanticRoles: (source: string, mode: Mode) => Roles}} VariantEngine */
/**
 * @typedef {{
 *   base: Roles,
 *   mode: Mode,
 *   level?: string|null,
 *   variant?: unknown,
 *   seed?: unknown,
 *   catalogueSeed?: string|null,
 * }} ResolveInput
 */

/** The M3 baseline seed, used when no theme names one. */
export const BASELINE_SEED = '#6750a4';

/** @type {Record<ContrastLevel, number>} */
export const CONTRAST_LEVEL = {reduced: -1, standard: 0, medium: 0.5, high: 1};

/** @type {VariantEngine|null} */
let engine = null;
/** @type {Promise<VariantEngine>|null} */
let loading = null;

/** @param {VariantEngine|null} e */
export function registerVariantEngine(e) {
  engine = e;
}

export const isEngineReady = () => engine !== null;

/** Loads the engine once (cached promise) and registers it. */
export function loadVariantEngine() {
  if (!loading) {
    loading = import('./variant-engine.js').then((m) => {
      engine = m;
      return m;
    });
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}

/**
 * What this input asks for, with every untrusted value validated. Pure and cheap.
 * @param {ResolveInput} input
 */
function plan({base, level, variant, seed, catalogueSeed}) {
  const numeric = CONTRAST_LEVEL[/** @type {ContrastLevel} */ (level ?? 'standard')] ?? 0;
  /** @type {Variant|null} */
  let wanted = null;
  if (variant !== undefined && variant !== null && variant !== '') {
    if (typeof variant === 'string' && VARIANTS.includes(/** @type {Variant} */ (variant))) wanted = /** @type {Variant} */ (variant);
    else warnOnce(`unknown variant ${JSON.stringify(variant)}; using the default scheme. Expected one of ${VARIANTS.join(', ')}.`);
  }
  const explicit = seed !== undefined && seed !== null ? normalizeSeed(seed) : null;
  const seedInvalid = seed !== undefined && seed !== null && explicit === null;
  if (seedInvalid) warnOnce(`invalid seed ${JSON.stringify(seed)}; expected a hex colour such as #6750a4. Using the default scheme.`);
  const generateFrom = seedInvalid ? null : explicit || catalogueSeed || null;
  const generate = Boolean(wanted && wanted !== 'tonalSpot' && generateFrom);
  const keepStatic = !explicit && SEMANTIC_ROLES.every((k) => typeof base[k] === 'string');
  return {numeric, wanted, explicit, generateFrom, generate, keepStatic};
}

/**
 * True when this input cannot be fully resolved until the engine is loaded.
 * @param {ResolveInput} input
 */
export function needsEngine(input) {
  if (engine) return false;
  const p = plan(input);
  return p.generate || !p.keepStatic;
}

/**
 * @param {ResolveInput} input
 *   `base`: the scheme the caller chose for `mode`. `seed`: an explicit seed. `catalogueSeed`: the named theme's own
 *   seed, used when `seed` is not given.
 * @returns {Roles}
 */
export function resolveColors(input) {
  const {base, mode} = input;
  try {
    const p = plan(input);
    /** @type {Roles} */
    let colors;
    if (p.generate && engine) colors = engine.generateVariant(/** @type {string} */ (p.generateFrom), /** @type {Variant} */ (p.wanted), mode, p.numeric);
    else if (p.numeric !== 0 && base.primary) colors = contrastAdjust(base, p.numeric);
    else colors = base;

    /** @type {Roles|null} */
    let status = null;
    if (p.keepStatic) status = /** @type {Roles} */ (Object.fromEntries(SEMANTIC_ROLES.map((k) => [k, base[k]])));
    else if (engine) status = engine.semanticRoles(p.generateFrom || normalizeSeed(base.primary) || BASELINE_SEED, mode);
    if (!status) return colors;
    const merged = {...colors, ...status};
    return p.numeric !== 0 ? contrastAdjust(merged, p.numeric, SEMANTIC_PLAN) : merged;
  } catch (e) {
    warnOnce(`could not resolve the theme (${e instanceof Error ? e.message : String(e)}); using the default scheme.`);
    return base;
  }
}
