// @ts-check
/**
 * Semantic status roles: success, warning, info. Material 3 has `error` and nothing else for state, so an
 * app that needs "saved", "careful" and "FYI" ends up inventing three hexes that never match its theme.
 *
 * Each role is the M3 custom-colour recipe: a fixed source colour is harmonised toward the theme's seed
 * (`Blend.harmonize`: its hue moves toward the seed by at most 15 degrees, so green stays green and amber
 * stays amber but both sit in the same family as the theme), and the result's hue and chroma become a tonal
 * palette. The four roles are read from it at the SAME tones M3 uses for `error`:
 *
 *               base  on-base  container  on-container
 *     light      40     100       90          10
 *     dark       80      20       30          90
 *
 * Tone is CIE L*, so those pairs clear 4.5:1 by construction (the smallest, on-base on base in dark, is
 * about 5.2:1). Medium and high contrast raise them further through `contrastAdjust` with SEMANTIC_PLAN.
 *
 * The roles do not depend on the scheme variant: a Monochrome theme still has a green success, because
 * the meaning of the colour is the point of the role.
 */
import {Hct} from './vendor/material-color-utilities/hct/hct.js';
import {Blend} from './vendor/material-color-utilities/blend/blend.js';
import {TonalPalette} from './vendor/material-color-utilities/palettes/tonal_palette.js';

/** @typedef {'light'|'dark'} Mode */
/** @typedef {'success'|'warning'|'info'} Semantic */

/** @type {readonly Semantic[]} */
export const SEMANTICS = ['success', 'warning', 'info'];

/** Source colours before harmonising: Material green 800, amber 800-ish and blue 700. */
export const SEMANTIC_SOURCES = /** @type {const} */ ({success: '#2e7d32', warning: '#f9a825', info: '#1976d2'});

/** The twelve role names, in the order they are written to the exports. */
export const SEMANTIC_ROLES = SEMANTICS.flatMap((name) => {
  const Name = name[0].toUpperCase() + name.slice(1);
  return [name, `on${Name}`, `${name}Container`, `on${Name}Container`];
});

const TONES = {
  light: {base: 40, on: 100, container: 90, onContainer: 10},
  dark: {base: 80, on: 20, container: 30, onContainer: 90},
};

/** @param {number} argb */
const toHex = (argb) => '#' + (argb & 0xffffff).toString(16).padStart(6, '0');
/** @param {string} hex */
const toArgb = (hex) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

/** @type {Map<string, Record<string, string>>} */
const cache = new Map();

/**
 * The twelve semantic roles for a theme whose seed (or primary) is `source`.
 * @param {string} source `#rrggbb`
 * @param {Mode} mode
 * @returns {Record<string, string>}
 */
export function semanticRoles(source, mode) {
  if (typeof source !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(source)) throw new TypeError(`source must be a #rrggbb colour, got ${String(source)}`);
  const key = `${source.toLowerCase()}|${mode}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const t = TONES[mode];
  /** @type {Record<string, string>} */
  const out = {};
  for (const name of SEMANTICS) {
    const Name = name[0].toUpperCase() + name.slice(1);
    const harmonised = Blend.harmonize(toArgb(SEMANTIC_SOURCES[name]), toArgb(source));
    const palette = TonalPalette.fromHct(Hct.fromInt(harmonised));
    out[name] = toHex(palette.tone(t.base));
    out[`on${Name}`] = toHex(palette.tone(t.on));
    out[`${name}Container`] = toHex(palette.tone(t.container));
    out[`on${Name}Container`] = toHex(palette.tone(t.onContainer));
  }
  cache.set(key, out);
  return out;
}
