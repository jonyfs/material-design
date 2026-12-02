/** Helpers for the per-shop identity tables (tenants/<slug>/identity.ts). Pure functions over the library tokens. */
import type {TextStyle} from '../../../rn';
import tokens from '../../../theme/tokens';

export type ShapeScale = Record<keyof typeof tokens.shape, number>;

const base = tokens.shape;
/** The library shape scale, multiplied by `f` and clamped to `full` for the full-round token. */
export const scaled = (f: number, full: number): ShapeScale => {
  const r = (v: number) => Math.round(v * f);
  return {none: 0, extraSmall: r(base.extraSmall), small: r(base.small), medium: r(base.medium), large: r(base.large), largeIncreased: r(base.largeIncreased),
    extraLarge: r(base.extraLarge), extraLargeIncreased: r(base.extraLargeIncreased), extraExtraLarge: r(base.extraExtraLarge), full};
};

type Ts = typeof tokens.typescale;
const weightOf = (w: string): TextStyle['fontWeight'] => (w === '500' || w === '700' ? w : '400');
const styleOf = (v: {fontSize: number; lineHeight: number; fontWeight: string; letterSpacing?: number}): TextStyle => ({
  fontSize: v.fontSize, lineHeight: v.lineHeight, fontWeight: weightOf(v.fontWeight), ...(v.letterSpacing === undefined ? {} : {letterSpacing: v.letterSpacing}),
});
/** The library type scale as plain text styles, built field by field so no cast is needed. */
const BASE: Record<string, TextStyle> = Object.fromEntries(Object.entries(tokens.typescale).map(([k, v]) => [k, styleOf(v)]));
/** The full type scale with the given per-role patches applied. */
export const T = (patch: Record<string, TextStyle>): Record<string, TextStyle> => {
  const out: Record<string, TextStyle> = {};
  for (const k of Object.keys(BASE)) out[k] = {...BASE[k], ...(patch[k] || {})};
  return out;
};
/** Emphasized variants of the named type roles. */
export const emphasized = (...roles: (keyof Ts)[]): Record<string, TextStyle> => Object.fromEntries(roles.map((r) => [r, {...BASE[`${r}Emphasized`]}]));
