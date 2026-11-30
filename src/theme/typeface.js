import tokens from './tokens.js';

const NONE = Object.freeze({});

/**
 * The font family a component should put on text it draws, taken from the theme's `typeface` token.
 *
 * Returns `{fontFamily}` only when the theme carries a family other than the one the library ships.
 * The shipped values (`Roboto-Regular` and friends) are native PostScript names, not CSS families:
 * writing one on the web would replace the face the page already inherits with the browser default.
 * So the shipped theme adds nothing and a consumer who sets its own `typeface.plain` gets it on every
 * component that spreads this, with no wrapper around `Text` or `TextInput`.
 *
 * @param {{typeface?: Record<string, string>} | null | undefined} theme the result of `useTheme()`
 * @param {'plain' | 'brand' | 'mono' | 'variable'} [role] the typeface role, `plain` for running text
 * @returns {{fontFamily?: string}}
 */
export function textFace(theme, role = 'plain') {
  const family = theme?.typeface?.[role];
  return family && family !== tokens.typeface[role] ? {fontFamily: family} : NONE;
}
