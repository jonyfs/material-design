import tokens from './tokens.js';

const NONE = Object.freeze({});

/**
 * The CSS font stacks for the shipped names. The shipped values (`Roboto-Regular` and friends) are native
 * PostScript names; a browser has no family of that name, so writing one would fall back to the default face.
 * The stacks are the ones `tokens/typography.css` already uses, so a component and the page agree.
 * @type {Record<string, string>}
 */
const WEB_STACK = {
  [tokens.typeface.brand]: 'Roboto, system-ui, sans-serif',
  [tokens.typeface.plain]: 'Roboto, system-ui, sans-serif',
  [tokens.typeface.mono]: "'Google Sans Mono', 'Roboto Mono', ui-monospace, monospace",
  [tokens.typeface.variable]: "'Roboto Flex', Roboto, system-ui, sans-serif",
};

/** True on the web (including react-native-web), false on device and under Node. */
function onWeb() {
  return typeof document !== 'undefined' && !(typeof navigator !== 'undefined' && navigator.product === 'ReactNative');
}

/**
 * The font family a component should put on text it draws, taken from the theme's `typeface` token.
 *
 * - On the web the shipped names resolve to their CSS stack (`Roboto-Regular` becomes `Roboto, system-ui,
 *   sans-serif`), so the shipped theme gets a real family and a consumer face is passed through untouched.
 * - On device the shipped names add nothing (the app links fonts whose PostScript names match, and the platform
 *   default is the fallback); only a consumer's own family is returned.
 *
 * @param {{typeface?: Record<string, string>} | null | undefined} theme the result of `useTheme()`
 * @param {'plain' | 'brand' | 'mono' | 'variable'} [role] the typeface role, `plain` for running text
 * @param {'web' | 'native'} [platform] defaults to the runtime
 * @returns {{fontFamily?: string}}
 */
export function textFace(theme, role = 'plain', platform = onWeb() ? 'web' : 'native') {
  const family = theme?.typeface?.[role];
  if (!family) return NONE;
  if (family === tokens.typeface[role]) return platform === 'web' && WEB_STACK[family] ? {fontFamily: WEB_STACK[family]} : NONE;
  return {fontFamily: family};
}

/**
 * A style with the theme face underneath it: the face comes first, so a `fontFamily` the caller wrote wins.
 * When there is nothing to add the caller's style comes back as the same value, so applying this twice, or
 * on top of a component that already spread `textFace`, changes nothing.
 *
 * @template S
 * @param {S} style the caller's style prop
 * @param {{typeface?: Record<string, string>} | null | undefined} theme
 * @param {'plain' | 'brand' | 'mono' | 'variable'} [role]
 * @param {'web' | 'native'} [platform]
 * @returns {S | {fontFamily?: string} | [{fontFamily?: string}, S]}
 */
export function withTextFace(style, theme, role = 'plain', platform) {
  const face = textFace(theme, role, platform);
  if (face === NONE) return style;
  return style == null ? face : [face, style];
}

/** The typescale roles `tokens.css` sets in `--font-brand`: display, headline and title large. */
export const BRAND_ROLES = Object.freeze(['displayLarge', 'displayMedium', 'displaySmall', 'headlineLarge', 'headlineMedium', 'headlineSmall', 'titleLarge']
  .flatMap((role) => [role, `${role}Emphasized`]));

/** A branded copy back to the style it was made from, so a nested theme can swap or drop the face. */
const UNBRANDED = new WeakMap();
/**
 * Set on a branded copy to the face that was added. Spread copies symbol keys, so `{...typescale.titleLarge, fontSize: 30}`
 * still says its `fontFamily` came from here and not from the consumer.
 */
const BRAND_FACE = Symbol('brandFace');
/** One branded copy per style and family, so the same input keeps the same identity. */
const BRANDED = new WeakMap();
const THEMES = new WeakMap();
/** Typescale by input typescale and family: `{...theme, typeface}` written inline must not change it on every render. */
const SCALES = new WeakMap();

function brandedStyle(style, family) {
  let byFamily = BRANDED.get(style);
  if (!byFamily) BRANDED.set(style, (byFamily = new Map()));
  let out = byFamily.get(family);
  if (!out) {
    out = Object.freeze({...style, fontFamily: family, [BRAND_FACE]: family});
    byFamily.set(family, out);
    UNBRANDED.set(out, style);
  }
  return out;
}

/** `style` as it was before a face was added here, whether it is the branded copy or a spread of one. */
function unbranded(style) {
  const known = UNBRANDED.get(style);
  if (known) return known;
  const added = /** @type {{[BRAND_FACE]?: string}} */ (style)[BRAND_FACE];
  if (!added || added !== style.fontFamily) return style;
  const {fontFamily, [BRAND_FACE]: mark, ...rest} = /** @type {{fontFamily?: string, [BRAND_FACE]?: string}} */ (style);
  const base = Object.freeze(rest);
  UNBRANDED.set(style, base);
  return base;
}

/** `scale` with `family` on the brand roles, or with none; `scale` itself when that changes nothing. */
function brandedScale(scale, family) {
  const next = {...scale};
  let changed = false;
  for (const role of BRAND_ROLES) {
    const current = scale[role];
    if (!current) continue;
    const base = unbranded(current);
    const wanted = family && !base.fontFamily ? brandedStyle(base, family) : base;
    if (wanted !== current) {
      next[role] = wanted;
      changed = true;
    }
  }
  return changed ? next : scale;
}

/**
 * The theme with the consumer's `typeface.brand` on the brand roles of its typescale. `useTheme` applies it, so
 * a component only has to spread `typescale.headlineSmall` to get the face.
 *
 * Under the shipped brand name nothing is added, on every platform: the theme comes back as it was and running
 * text keeps `typeface.plain` (see `rnText.tsx`). That also means no font name reaches a device unless the
 * consumer chose it; iOS can raise an error for a family that is not linked into the app.
 *
 * A nested theme swaps or drops the face on a spread copy of a branded style too. It cannot tell, and keeps the
 * face, when the copy lost its symbol keys (JSON, `StyleSheet.flatten` of an array, a rebuild key by key) or when
 * the same family name was written over the copy, and it leaves a copy placed in a non-brand role as it is.
 *
 * @template {{typescale?: object, typeface?: Record<string, string>}} T
 * @param {T} theme
 * @returns {T}
 */
export function withBrandTypescale(theme) {
  const cached = THEMES.get(theme);
  if (cached) return /** @type {T} */ (cached);
  const scale = /** @type {Record<string, {fontFamily?: string}> | undefined} */ (theme.typescale);
  if (!scale) return theme;
  const family = textFace(theme, 'brand', 'native').fontFamily;
  let byFamily = SCALES.get(scale);
  if (!byFamily) SCALES.set(scale, (byFamily = new Map()));
  let next = byFamily.get(family);
  if (!next) byFamily.set(family, (next = brandedScale(scale, family)));
  const out = next === scale ? theme : {...theme, typescale: next};
  THEMES.set(theme, out);
  return out;
}

/** True when the family that wins in `style` is one `withBrandTypescale` added, not one the caller wrote. */
function addedFamilyWins(style) {
  let added = false;
  for (const entry of [style].flat(Infinity)) {
    if (entry && entry.fontFamily !== undefined) added = entry[BRAND_FACE] === entry.fontFamily;
  }
  return added;
}

/**
 * The style list of `VariableHeading`. On device the heading draws in the consumer's brand face. On the web the
 * axes need Roboto Flex, so a `typescale` entry passed as `style`, which carries the brand, must not replace it.
 *
 * @param {object} args
 * @param {{typeface?: Record<string, string>} | null | undefined} args.theme
 * @param {boolean} args.web
 * @param {object} args.base the component's own style, under everything else
 * @param {{fontFamily?: string, [key: string]: unknown}} args.axisStyle
 * @param {object | undefined} args.style the caller's style prop. A `fontFamily` written there wins; one that
 * `withBrandTypescale` added does not on the web. A copy that lost its symbol keys (JSON, `StyleSheet.flatten` of
 * an array) counts as written.
 */
export function headingStyles({theme, web, base, axisStyle, style}) {
  const brand = textFace(theme, 'brand', 'native').fontFamily;
  const face = !web && brand ? {fontFamily: brand} : null;
  const keepAxes = web && addedFamilyWins(style) ? {fontFamily: axisStyle.fontFamily} : null;
  return [base, face, axisStyle, style, keepAxes];
}
