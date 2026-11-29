// @ts-check
/**
 * Material 3 scheme variants, generated from a seed colour at run time.
 *
 * The catalogue's 101 schemes are all "tonal spot" and ship as static values. A variant is a different
 * RECIPE for the same seed: it changes how much chroma each palette gets and which hue the secondary and
 * tertiary palettes sit on, not the tones the roles are read from. The recipes are Google's, taken from the
 * vendored material-color-utilities (`./vendor/material-color-utilities`, Apache-2.0) rather than re-derived,
 * so a variant here is the same object the Android and Flutter implementations build.
 *
 *   tonalSpot   the default: the catalogue's own scheme (`tokens/_hct.js`), so nothing changes unless asked
 *   neutral     near-grey; chroma only hints at the seed
 *   vibrant     the most saturated primary, hue-shifted secondary and tertiary
 *   expressive  primary rotated 240 degrees, so the seed is not the dominant colour
 *   fidelity    keeps the seed itself as the primary container and its complement as tertiary
 *   content     as fidelity, but the tertiary is the seed's analogous neighbour
 *   monochrome  no chroma at all
 *   rainbow     full-chroma primary on a grey neutral
 *   fruitSalad  primary and secondary rotated minus 50 degrees from the seed
 *
 * Contrast: for a variant other than `tonalSpot` the contrast level goes to the library, which applies its
 * own contrast curves (reduced -1, standard 0, medium 0.5, high 1). `tonalSpot` keeps this repository's
 * `contrastAdjust` path, which is what the catalogue has always used.
 */
import '../../tokens/_hct.js';
import '../../tokens/dynamic-color.js';
import {Hct} from './vendor/material-color-utilities/hct/hct.js';
import {Blend} from './vendor/material-color-utilities/blend/blend.js';
import {MaterialDynamicColors} from './vendor/material-color-utilities/dynamiccolor/material_dynamic_colors.js';
import {SchemeNeutral} from './vendor/material-color-utilities/scheme/scheme_neutral.js';
import {SchemeVibrant} from './vendor/material-color-utilities/scheme/scheme_vibrant.js';
import {SchemeExpressive} from './vendor/material-color-utilities/scheme/scheme_expressive.js';
import {SchemeFidelity} from './vendor/material-color-utilities/scheme/scheme_fidelity.js';
import {SchemeContent} from './vendor/material-color-utilities/scheme/scheme_content.js';
import {SchemeMonochrome} from './vendor/material-color-utilities/scheme/scheme_monochrome.js';
import {SchemeRainbow} from './vendor/material-color-utilities/scheme/scheme_rainbow.js';
import {SchemeFruitSalad} from './vendor/material-color-utilities/scheme/scheme_fruit_salad.js';

/** @typedef {'tonalSpot'|'neutral'|'vibrant'|'expressive'|'fidelity'|'content'|'monochrome'|'rainbow'|'fruitSalad'} Variant */
/** @typedef {'light'|'dark'} Mode */
/** @typedef {Record<string, string>} Roles */

/** @type {readonly Variant[]} */
export const VARIANTS = ['tonalSpot', 'neutral', 'vibrant', 'expressive', 'fidelity', 'content', 'monochrome', 'rainbow', 'fruitSalad'];

/** @type {Record<Variant, string>} */
export const VARIANT_LABELS = {
  tonalSpot: 'Tonal Spot',
  neutral: 'Neutral',
  vibrant: 'Vibrant',
  expressive: 'Expressive',
  fidelity: 'Fidelity',
  content: 'Content',
  monochrome: 'Monochrome',
  rainbow: 'Rainbow',
  fruitSalad: 'Fruit Salad',
};

/** The role names read from the library, in the casing `useTheme().colors` already uses. */
const ROLE_NAMES = /** @type {const} */ ([
  'background', 'onBackground', 'surface', 'surfaceDim', 'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow',
  'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
  'inverseSurface', 'inverseOnSurface', 'outline', 'outlineVariant', 'shadow', 'scrim', 'surfaceTint', 'primary', 'onPrimary',
  'primaryContainer', 'onPrimaryContainer', 'inversePrimary', 'secondary', 'onSecondary', 'secondaryContainer',
  'onSecondaryContainer', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError',
  'errorContainer', 'onErrorContainer', 'primaryFixed', 'primaryFixedDim', 'onPrimaryFixed', 'onPrimaryFixedVariant',
  'secondaryFixed', 'secondaryFixedDim', 'onSecondaryFixed', 'onSecondaryFixedVariant', 'tertiaryFixed', 'tertiaryFixedDim',
  'onTertiaryFixed', 'onTertiaryFixedVariant',
]);

const CONSTRUCTORS = {
  neutral: SchemeNeutral,
  vibrant: SchemeVibrant,
  expressive: SchemeExpressive,
  fidelity: SchemeFidelity,
  content: SchemeContent,
  monochrome: SchemeMonochrome,
  rainbow: SchemeRainbow,
  fruitSalad: SchemeFruitSalad,
};

const HEX = /^#[0-9a-fA-F]{6}$/;

/** @param {number} argb */
const toHex = (argb) => '#' + (argb & 0xffffff).toString(16).padStart(6, '0');
/** @param {string} hex */
const toArgb = (hex) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

/** @param {string} seed */
function assertSeed(seed) {
  if (typeof seed !== 'string' || !HEX.test(seed)) throw new TypeError(`seed must be a #rrggbb colour, got ${String(seed)}`);
}

/** @type {Map<string, Roles>} */
const cache = new Map();

/**
 * The default variant for an arbitrary seed: the generator that produced the 101 catalogue schemes.
 * @param {string} seed
 * @param {Mode} mode
 * @param {number} level
 * @returns {Roles}
 */
function tonalSpot(seed, mode, level) {
  const g = /** @type {any} */ (globalThis);
  const standard = g.MDDynamicColor.schemeFromSeed(seed)[mode];
  if (!level) return standard;
  const built = g.MDHct.buildScheme(seed, {contrast: level})[mode];
  return {...standard, ...built, background: built.surface, onBackground: built.onSurface, surfaceTint: built.primary};
}

/**
 * A full role map for `seed`, `variant`, `mode` and a contrast level (-1 reduced, 0 standard, 0.5 medium, 1 high).
 * Roles are lower-case `#rrggbb`. Results are cached per argument tuple.
 *
 * @param {string} seed
 * @param {Variant} variant
 * @param {Mode} mode
 * @param {number} [level]
 * @returns {Roles}
 */
export function generateVariant(seed, variant, mode, level = 0) {
  assertSeed(seed);
  if (!VARIANTS.includes(variant)) throw new TypeError(`unknown variant "${String(variant)}"; expected one of ${VARIANTS.join(', ')}`);
  const key = `${seed.toLowerCase()}|${variant}|${mode}|${level}`;
  const hit = cache.get(key);
  if (hit) return hit;
  /** @type {Roles} */
  let roles;
  if (variant === 'tonalSpot') {
    roles = tonalSpot(seed.toLowerCase(), mode, level);
  } else {
    const Scheme = CONSTRUCTORS[variant];
    const scheme = new Scheme(Hct.fromInt(toArgb(seed)), mode === 'dark', level);
    roles = {};
    for (const name of ROLE_NAMES) roles[name] = toHex(MaterialDynamicColors[name].getArgb(scheme));
  }
  cache.set(key, roles);
  return roles;
}

/**
 * `Blend.harmonize`: rotate the hue of `design` toward `source` by at most 15 degrees, keeping its chroma and tone.
 * @param {string} design
 * @param {string} source
 */
export function harmonizeHex(design, source) {
  assertSeed(design);
  assertSeed(source);
  return toHex(Blend.harmonize(toArgb(design), toArgb(source)));
}
