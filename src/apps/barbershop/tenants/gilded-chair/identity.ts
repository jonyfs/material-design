import type {IdentityLook} from '../identity';
import {scaled, T} from '../identity-helpers';

/** The The Gilded Chair look: shape scale, type, hero, shapes, wording and motion. Data only. */
const look: IdentityLook = {
  shape: scaled(0.1, 9999), hero: 'monogram', shapes: ['diamond', 'gem', 'slanted'], language: 'Sharp and quiet', look: 'Near-neutral surfaces, gold rules, wide tracked labels',
  typescale: T({headlineLarge: {fontSize: 34, lineHeight: 46, fontWeight: '400', letterSpacing: 0.4}, headlineMedium: {lineHeight: 42, letterSpacing: 0.3}, titleLarge: {letterSpacing: 0.4}, labelSmall: {textTransform: 'uppercase', letterSpacing: 2}, labelMedium: {textTransform: 'uppercase', letterSpacing: 1.8}, labelLarge: {textTransform: 'uppercase', letterSpacing: 1.6}}),
  motion: {stiffness: 90, damping: 24, mass: 1.4, curtainMs: 760},
};
export default look;
