import {compositeOver, contrastRatio} from '../stateLayer-core.js';

/** What small text needs (WCAG 1.4.3). */
const TEXT = 4.5;
/** How much ink a track carries. It stands out as much as M3's own `surfaceContainerHighest` does on `surface`. */
const TRACK = 0.12;
/** And a container: more, so that a selected part shows on a track, and still little enough to read text on it. */
const CONTAINER = 0.24;

/** @typedef {typeof import('../../theme/tokens.js').palette.light} Colors */

/** `top` at `alpha` over an opaque `bottom`, as `#rrggbb`. */
const mix = (/** @type {string} */ top, /** @type {string} */ bottom, /** @type {number} */ alpha) => {
  const t = compositeOver(top, bottom);
  const rgb = compositeOver([t[0], t[1], t[2], alpha], bottom);
  return '#' + rgb.slice(0, 3).map((/** @type {number} */ v) => Math.round(v).toString(16).padStart(2, '0')).join('');
};

/**
 * `inversePrimary`, moved towards `inverseOnSurface` only as far as small text needs, on `inverseSurface` and on a track
 * over it (the label of a focused field). M3 asks 3:1 of the first pair at the standard contrast level.
 * @param {Colors} colors
 * @returns {string}
 */
export function inverseAccent({inversePrimary, inverseOnSurface, inverseSurface}) {
  const track = mix(inverseOnSurface, inverseSurface, TRACK);
  const reads = (/** @type {string} */ c) => contrastRatio(c, inverseSurface) >= TEXT && contrastRatio(c, track) >= TEXT;
  if (reads(inversePrimary)) return inversePrimary;
  for (let part = 1; part < 10; part += 1) {
    const mixed = mix(inverseOnSurface, inversePrimary, part / 10);
    if (reads(mixed)) return mixed;
  }
  return inverseOnSurface;
}

/**
 * The same roles, for components that sit on `inverseSurface`. M3 has three inverse roles and a component may read any
 * of sixty, so every role is answered from those three: the surfaces are the inverse surface, what is written on them is
 * its on-colour, the accents are the inverse accent, and containers, with the highest surface that
 * tracks and skeletons are drawn in, are the surface with a little ink. Status colours
 * have no inverse, so they take the ink: on this surface a warning is its words and its icon.
 * `inverseSurface`, `inverseOnSurface`, `shadow` and `scrim` keep their values, and `inversePrimary` is the readable accent.
 * @param {Colors} colors
 * @returns {Colors}
 */
export function inverseColors(colors) {
  const ground = colors.inverseSurface, ink = colors.inverseOnSurface, accent = inverseAccent(colors);
  const container = mix(ink, ground, CONTAINER), track = mix(ink, ground, TRACK);
  const answer = (/** @type {string} */ role) => {
    if (/^(inverseSurface|inverseOnSurface|shadow|scrim)$/.test(role)) return undefined;
    if (/^on.+(Container|Fixed|FixedVariant)$/.test(role) || /^on(Surface|Background)/.test(role) || /^outline/.test(role)) return ink;
    if (/^on/.test(role)) return ground;
    if (role === 'surfaceContainerHighest') return track; // skeletons, tracks and filled cards, drawn straight on the surface
    if (/^(surface(?!Tint)|background)/.test(role)) return ground;
    if (/(Container|Fixed|FixedDim)$/.test(role)) return container;
    if (/^(primary|secondary|tertiary|surfaceTint|inversePrimary)$/.test(role)) return accent;
    return ink;
  };
  return /** @type {Colors} */ (Object.fromEntries(Object.entries(colors).map(([role, value]) => [role, answer(role) ?? value])));
}
