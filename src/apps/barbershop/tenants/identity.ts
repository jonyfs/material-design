/**
 * The six tenant identities as ONE typed table. Colour, variant and seed come from the engine's tenant data
 * (`tenants/<slug>/index.js`, `theme` block); each shop's look lives in `tenants/<slug>/identity.ts`, and this file
 * registers them and adds the lookups. Adding a tenant is data, not code.
 *
 * ThemeProvider has no per-tenant shape or type prop, so `theme.tsx` wraps the tree with a ThemeContext value whose
 * `shape` and `typescale` come from here.
 */
import type {TextStyle} from '../../../rn';
import {tenants} from '../features/engine/engine';
import type {ShapeScale} from './identity-helpers';
import oldMill from './old-mill/identity';
import neonFade from './neon-fade/identity';
import gildedChair from './gilded-chair/identity';
import cornerCuts from './corner-cuts/identity';
import beardBladeLab from './beard-blade-lab/identity';
import studioNine from './studio-nine/identity';

export type {ShapeScale} from './identity-helpers';
export type HeroKind = 'masthead' | 'numerals' | 'monogram' | 'greeting' | 'shelf' | 'collage';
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
/** What a shop's identity.ts supplies: everything in Identity except the fields the tenant data already owns. */
export type IdentityLook = Omit<Identity, 'slug' | 'name' | 'short' | 'tagline' | 'city' | 'themeSlug' | 'seed' | 'variant'>;

const LOOK: Record<string, IdentityLook> = {
  'old-mill': oldMill,
  'neon-fade': neonFade,
  'gilded-chair': gildedChair,
  'corner-cuts': cornerCuts,
  'beard-blade-lab': beardBladeLab,
  'studio-nine': studioNine,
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
