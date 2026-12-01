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
