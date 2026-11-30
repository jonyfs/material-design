/**
 * MD3 contrast levels, applied to an already-resolved scheme.
 *
 * MD3 has three user-selectable contrast levels — standard, medium, high — and this project shipped
 * only standard. That is not a missing nicety: the levels exist because low vision is a spectrum, the
 * OS asks the user which one they need, and a design system that ignores the answer silently overrides
 * them.
 *
 * `tokens/_hct.js` can generate a contrast level from a SEED, which is the right thing when a seed is
 * what you have. Here it is not: `ThemeProvider` holds a resolved role map, and several of the 100
 * catalogue schemes are authored brand values rather than generated ones. So the adjustment works from
 * the scheme itself — each foreground role keeps its own hue and chroma and moves only in lightness,
 * until it meets the contrast ratio its level asks for against the role it sits on. That is what keeps
 * a high-contrast Spotify still recognisably Spotify.
 *
 * Ratios and curves are MCU's, not invented, and the plan mirrors `_hct.js`'s: fills resolve before the
 * on-colours that sit on them, and containers hold still so a tonal button does not darken into a
 * filled one and lose the variant distinction.
 */

/* The engine registers itself on `globalThis.MDHct`. Importing it here, rather than hoping a host page loaded
   it, is what makes the medium and high levels actually do something in a bundled app: `require` does not
   exist under Vite or Metro's ESM path, so the lookup below used to find nothing and return the scheme
   untouched. */
import '../../tokens/_hct.js';

const engine = () => {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  if (g.MDHct) return g.MDHct;
  if (typeof require === 'function') return require('../../tokens/_hct.js');
  return null;
};

/* [foreground role, background role, [low, standard, medium, high] target ratios] */
const PLAN = [
  ['primary', 'surface', [3, 4.5, 7, 11]],
  ['secondary', 'surface', [3, 4.5, 7, 11]],
  ['tertiary', 'surface', [3, 4.5, 7, 11]],
  ['error', 'surface', [3, 4.5, 7, 11]],
  ['onSurface', 'surface', [4.5, 7, 11, 21]],
  ['onSurfaceVariant', 'surface', [3, 4.5, 7, 11]],
  ['outline', 'surface', [1.5, 3, 4.5, 7]],
  ['outlineVariant', 'surface', [1, 1, 3, 4.5]],
  ['onPrimary', 'primary', [4.5, 7, 11, 21]],
  ['onSecondary', 'secondary', [4.5, 7, 11, 21]],
  ['onTertiary', 'tertiary', [4.5, 7, 11, 21]],
  ['onError', 'error', [4.5, 7, 11, 21]],
  ['onPrimaryContainer', 'primaryContainer', [4.5, 7, 11, 21]],
  ['onSecondaryContainer', 'secondaryContainer', [4.5, 7, 11, 21]],
  ['onTertiaryContainer', 'tertiaryContainer', [4.5, 7, 11, 21]],
  ['onErrorContainer', 'errorContainer', [4.5, 7, 11, 21]],
  ['inverseOnSurface', 'inverseSurface', [4.5, 7, 11, 21]],
  ['inversePrimary', 'inverseSurface', [3, 4.5, 7, 11]],
];

/* Semantic status roles (see semantic-roles.js). Kept apart from PLAN so the catalogue's own roles are
   adjusted by exactly the plan they always were: a caller that holds a native-contrast scheme can run this
   one alone. Fills are judged as non-text against the surface, the on-colours as text on their fill. The reduced-contrast
   point is 4.6 rather than 4.5 so that rounding to a hex byte cannot land a status text pair under the 4.5:1 floor. */
export const SEMANTIC_PLAN = ['success', 'warning', 'info'].flatMap((name) => {
  const Name = name[0].toUpperCase() + name.slice(1);
  return [
    [name, 'surface', [3, 4.5, 7, 11]],
    [`on${Name}`, name, [4.6, 7, 11, 21]],
    [`on${Name}Container`, `${name}Container`, [4.6, 7, 11, 21]],
  ];
});

export {PLAN};

const curveAt = ([low, normal, medium, high], level) => {
  const lerp = (a, b, k) => a + (b - a) * k;
  if (level <= -1) return low;
  if (level < 0) return lerp(low, normal, level + 1);
  if (level < 0.5) return lerp(normal, medium, level / 0.5);
  if (level < 1) return lerp(medium, high, (level - 0.5) / 0.5);
  return high;
};

/**
 * `colors` → the same map with foregrounds re-toned for `level` (−1 reduced … 0 standard … 1 high).
 * `plan` defaults to the catalogue roles; pass SEMANTIC_PLAN to adjust the status roles alone.
 * Returns the input untouched at standard, or if the colour engine is not loaded — a page that cannot
 * do the arithmetic should render the authored scheme, not fail.
 *
 * The curve is a FLOOR, not a target. MCU derives every level from the curve including standard, so its
 * "normal" value IS its standard scheme; the catalogue here uses the classic fixed tones, which sit well
 * above that floor. Applying the curve verbatim made MEDIUM contrast less legible than standard — the
 * one thing a contrast level must never do. Above standard a candidate has to BEAT what the role already
 * has; below standard, where less contrast is the actual request, it wins outright.
 */
export function contrastAdjust(colors, level, plan = PLAN) {
  const hct = engine();
  if (!hct || !level) return colors;
  const toneOf = (hex) => hct.rgb2lab(hex)[0];
  const out = {...colors};
  for (const [fg, bg, curve] of plan) {
    if (!out[fg] || !out[bg]) continue;
    const bgTone = toneOf(out[bg]);
    const candidate = hct.foregroundTone(bgTone, curveAt(curve, level));
    if (level > 0 && hct.ratioOfTones(candidate, bgTone) <= hct.ratioOfTones(toneOf(out[fg]), bgTone)) continue;
    const {hue, chroma} = hct.cam16(out[fg]);
    out[fg] = hct.hct(hue, chroma, candidate);
  }
  return out;
}

export default contrastAdjust;
