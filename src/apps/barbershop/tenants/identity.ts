/**
 * The six tenant identities as ONE typed table. Colour, variant and seed come from the engine's tenant data
 * (`tenants.js`, `theme` block); this file adds what only the UI knows: the shape scale, the type emphasis, the hero
 * composition and the motion personality. Adding a tenant is data, not code.
 *
 * ThemeProvider has no per-tenant shape or type prop, so `theme.tsx` wraps the tree with a ThemeContext value whose
 * `shape` and `typescale` come from here.
 */
import type {TextStyle} from '../../../rn';
import tokens from '../../../theme/tokens';
import {tenants} from '../features/engine/engine';

export type HeroKind = 'masthead' | 'numerals' | 'monogram' | 'greeting' | 'shelf' | 'collage';
export type ShapeScale = Record<keyof typeof tokens.shape, number>;
export interface Motion { /** Spring stiffness, damping and mass for morphs and the re-skin curtain. */ stiffness: number; damping: number; mass: number; /** Curtain length in ms. */ curtainMs: number }
export interface Identity {
  slug: string; name: string; short: string; tagline: string; city: string;
  /** ThemeProvider inputs. */
  themeSlug: string | null; seed: string; variant: string;
  shape: ShapeScale;
  typescale: Record<string, TextStyle>;
  hero: HeroKind;
  /** MaterialShape names that carry this brand (barbers, stickers, crest). */
  shapes: string[];
  /** One word for the shape language, shown in the switcher. */
  language: string;
  /** Plain words for the brand tagline of the look, shown in the switcher. */
  look: string;
  motion: Motion;
}

const base = tokens.shape;
const scaled = (f: number, full: number): ShapeScale => {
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
const T = (patch: Record<string, TextStyle>): Record<string, TextStyle> => {
  const out: Record<string, TextStyle> = {};
  for (const k of Object.keys(BASE)) out[k] = {...BASE[k], ...(patch[k] || {})};
  return out;
};
const emphasized = (...roles: (keyof Ts)[]): Record<string, TextStyle> => Object.fromEntries(roles.map((r) => [r, {...BASE[`${r}Emphasized`]}]));

const LOOK: Record<string, Omit<Identity, 'slug' | 'name' | 'short' | 'tagline' | 'city' | 'themeSlug' | 'seed' | 'variant'>> = {
  'old-mill': {
    shape: scaled(0.5, 14), hero: 'masthead', shapes: ['square', 'squircle', 'arch'], language: 'Square and sturdy', look: 'Brass, caps labels, a barber pole band',
    typescale: T({...emphasized('headlineMedium', 'headlineSmall', 'titleLarge'), labelLarge: {textTransform: 'uppercase', letterSpacing: 1.2}, labelMedium: {textTransform: 'uppercase', letterSpacing: 1.4}, labelSmall: {textTransform: 'uppercase', letterSpacing: 1.6}}),
    motion: {stiffness: 160, damping: 26, mass: 1.1, curtainMs: 520},
  },
  'neon-fade': {
    shape: scaled(1.5, 9999), hero: 'numerals', shapes: ['cookie6', 'burst', 'clover4', 'puffy'], language: 'Big and bouncy', look: 'Violet fade, huge time numerals, lowercase labels',
    typescale: T({...emphasized('displaySmall', 'headlineSmall', 'titleMedium'), displaySmall: {fontSize: 44, lineHeight: 48, fontWeight: '700', letterSpacing: -1}, labelLarge: {textTransform: 'lowercase', letterSpacing: -0.1}, labelMedium: {textTransform: 'lowercase', letterSpacing: -0.1}, titleSmall: {textTransform: 'lowercase', letterSpacing: -0.1}}),
    motion: {stiffness: 420, damping: 14, mass: 0.8, curtainMs: 360},
  },
  'gilded-chair': {
    shape: scaled(0.1, 9999), hero: 'monogram', shapes: ['diamond', 'gem', 'slanted'], language: 'Sharp and quiet', look: 'Near-neutral surfaces, gold rules, wide tracked labels',
    typescale: T({headlineLarge: {fontSize: 34, lineHeight: 46, fontWeight: '400', letterSpacing: 0.4}, headlineMedium: {lineHeight: 42, letterSpacing: 0.3}, titleLarge: {letterSpacing: 0.4}, labelSmall: {textTransform: 'uppercase', letterSpacing: 2}, labelMedium: {textTransform: 'uppercase', letterSpacing: 1.8}, labelLarge: {textTransform: 'uppercase', letterSpacing: 1.6}}),
    motion: {stiffness: 90, damping: 24, mass: 1.4, curtainMs: 760},
  },
  'corner-cuts': {
    shape: scaled(1.25, 9999), hero: 'greeting', shapes: ['flower', 'clover8', 'softBurst', 'bun', 'sunny'], language: 'Soft and friendly', look: 'Green and sunny, sticker shapes, a bigger base size',
    typescale: T({...emphasized('titleLarge', 'titleMedium', 'headlineSmall'), bodyMedium: {fontSize: 16, lineHeight: 24}, bodySmall: {fontSize: 14, lineHeight: 20}, labelLarge: {fontSize: 15}}),
    motion: {stiffness: 300, damping: 12, mass: 0.9, curtainMs: 420},
  },
  'beard-blade-lab': {
    shape: scaled(0.5, 8), hero: 'shelf', shapes: ['pixelTriangle', 'triangle', 'pentagon'], language: 'Technical and exact', look: 'Cypress, mono numerals, spec-sheet menus',
    typescale: T({...emphasized('titleMedium', 'titleSmall', 'headlineSmall'), labelSmall: {letterSpacing: 0.8}, labelMedium: {letterSpacing: 0.8}}),
    motion: {stiffness: 380, damping: 32, mass: 0.7, curtainMs: 300},
  },
  'studio-nine': {
    shape: scaled(1.6, 9999), hero: 'collage', shapes: ['squircle', 'oval', 'puffy', 'cookie9', 'clamShell'], language: 'Organic and airy', look: 'Rose, overlapping blobs, airy headlines',
    typescale: T({...emphasized('headlineMedium', 'headlineSmall'), headlineMedium: {lineHeight: 40, letterSpacing: -0.2}, bodyLarge: {lineHeight: 26}, bodyMedium: {lineHeight: 22}}),
    motion: {stiffness: 110, damping: 15, mass: 1.2, curtainMs: 640},
  },
};

const SHORT: Record<string, string> = {'old-mill': 'Old Mill', 'neon-fade': 'Neon Fade', 'gilded-chair': 'Gilded Chair', 'corner-cuts': 'Corner Cuts', 'beard-blade-lab': 'Blade Lab', 'studio-nine': 'Studio Nine'};
const built = new Map<string, Identity>();
/** The identity of a tenant slug. Throws for an unknown slug. */
export function identityOf(slug: string): Identity {
  const hit = built.get(slug);
  if (hit) return hit;
  const spec = tenants.bySlug(slug);
  const look = LOOK[slug];
  if (!spec || !look) throw new Error(`No identity for "${slug}".`);
  const id: Identity = {slug, name: spec.name, short: SHORT[slug] ?? spec.name, tagline: spec.tagline, city: spec.city, themeSlug: spec.theme.themeSlug, seed: spec.theme.seed, variant: spec.theme.variant, ...look};
  built.set(slug, id);
  return id;
}

export const SLUGS: string[] = tenants.SLUGS;
export const identities = (): Identity[] => SLUGS.map(identityOf);
