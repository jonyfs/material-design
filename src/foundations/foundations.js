// @ts-check
/**
 * Pure logic behind the `Theme/*` foundation pages in Storybook: which colour roles belong together, what a
 * contrast ratio allows, and how a spring token moves over time. No React, and no token value written down here:
 * everything is derived from the theme the caller passes.
 */
import {PLAN, SEMANTIC_PLAN} from '../theme/contrast.js';
import {stepResponse, toRNSpring} from '../theme/spring.js';

/** @typedef {[foreground: string, background: string]} RolePair */

const upperFirst = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);

/** `expressiveFastSpatial` to `Expressive fast spatial`. */
export function tokenLabel(/** @type {string} */ name) {
  return upperFirst(name.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase());
}

/** Keeps a left-to-right value (`#fef7ff`, `0.3`) in one piece inside right-to-left text (Unicode isolates). */
export function isolate(/** @type {string | number} */ value) {
  return `\u2066${value}\u2069`;
}

/**
 * The foregrounds M3 puts on background role `bg`, beyond what the contrast plans list.
 * @param {string} bg
 * @returns {string[]}
 */
function foregroundsFor(bg) {
  const fixed = /^(\w+Fixed)(Dim)?$/.exec(bg);
  if (fixed && !bg.startsWith('on')) return [`on${upperFirst(fixed[1] ?? '')}`, `on${upperFirst(fixed[1] ?? '')}Variant`];
  if (/^surface(Bright|Dim|Container\w*)$/.test(bg)) return ['onSurface'];
  return [`on${upperFirst(bg)}`];
}

/** @type {ReadonlyArray<readonly [title: string, test: RegExp]>} The first match wins. */
const GROUPS = [
  ['Fixed accents', /fixed/i],
  ['Inverse', /inverse/i],
  ['Status', /success|warning|info/i],
  ['Error', /error/i],
  ['Accents', /primary|secondary|tertiary/i],
  ['Surfaces and outlines', /./],
];
const GROUP_ORDER = ['Accents', 'Surfaces and outlines', 'Error', 'Status', 'Inverse', 'Fixed accents'];

/**
 * Role pairs of a resolved scheme, grouped. The pairs come from the plans in `contrast.js` (the ones the contrast
 * levels act on), plus the surface, background and fixed roles those plans leave alone.
 * @param {Record<string, string>} colors
 * @returns {{title: string, pairs: RolePair[]}[]}
 */
export function colorRoleGroups(colors) {
  /** @type {Map<string, RolePair>} */
  const pairs = new Map();
  const add = (/** @type {string} */ fg, /** @type {string} */ bg) => {
    if (colors[fg] && colors[bg]) pairs.set(`${fg}/${bg}`, [fg, bg]);
  };
  for (const [fg, bg] of [...PLAN, ...SEMANTIC_PLAN]) add(String(fg), String(bg));
  for (const bg of Object.keys(colors)) for (const fg of foregroundsFor(bg)) add(fg, bg);
  const titleOf = (/** @type {string} */ key) => GROUPS.find(([, re]) => re.test(key))?.[0];
  return GROUP_ORDER.map((title) => ({title, pairs: [...pairs].filter(([key]) => titleOf(key) === title).map(([, pair]) => pair)}))
    .filter((group) => group.pairs.length > 0);
}

/**
 * Roles no content sits on or is drawn with (`shadow`, `scrim`, `surfaceTint`).
 * @param {Record<string, string>} colors
 */
export function unpairedRoles(colors) {
  const paired = new Set(colorRoleGroups(colors).flatMap((g) => g.pairs.flat()));
  return Object.keys(colors).filter((role) => !paired.has(role));
}

/** `4.499` to `4.4:1`: rounded down, so a ratio never reads as a threshold it misses. */
export function formatRatio(/** @type {number} */ ratio) {
  return `${(Math.floor(ratio * 10 + 1e-9) / 10).toFixed(1)}:1`;
}

/** What WCAG 2.2 allows at this ratio: 1.4.6 (7), 1.4.3 (4.5), 1.4.3 large text and 1.4.11 graphics (3). */
export function contrastVerdict(/** @type {number} */ ratio) {
  if (ratio >= 7) return 'AAA text';
  if (ratio >= 4.5) return 'AA text';
  if (ratio >= 3) return 'Large text and graphics';
  return 'Decoration only';
}

/** @typedef {{damping: number, stiffness: number, mass?: number}} SpringToken `damping` is a ratio, as in the tokens. */

/** @param {SpringToken} token */
function responseOf(token) {
  const {damping, stiffness, mass} = toRNSpring(token);
  return (/** @type {number} */ ms) => stepResponse({c: damping, k: stiffness, m: mass}, ms / 1000);
}

/**
 * Milliseconds after which the spring stays within `tolerance` of its target.
 * @param {SpringToken} token
 */
export function settleTime(token, tolerance = 0.01, limit = 5000) {
  const at = responseOf(token);
  let last = 0;
  for (let ms = 0; ms <= limit; ms++) if (Math.abs(at(ms) - 1) > tolerance) last = ms;
  return Math.min(last + 1, limit);
}

/**
 * The spring's position from 0 to 1 (and past it, when it overshoots), sampled over `duration` milliseconds.
 * @param {SpringToken} token
 * @returns {{ms: number, value: number}[]}
 */
export function springCurve(token, /** @type {number} */ duration, steps = 120) {
  const at = responseOf(token);
  return Array.from({length: steps + 1}, (_, i) => {
    const ms = (duration * i) / steps;
    return {ms, value: at(ms)};
  });
}
