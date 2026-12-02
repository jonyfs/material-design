import type {IdentityLook} from '../identity';
import {emphasized, scaled, T} from '../identity-helpers';

/** The Studio Nine Unisex look: shape scale, type, hero, shapes, wording and motion. Data only. */
const look: IdentityLook = {
  shape: scaled(1.6, 9999), hero: 'collage', shapes: ['squircle', 'oval', 'puffy', 'cookie9', 'clamShell'], language: 'Organic and airy', look: 'Rose, overlapping blobs, airy headlines',
  typescale: T({...emphasized('headlineMedium', 'headlineSmall'), headlineMedium: {lineHeight: 40, letterSpacing: -0.2}, bodyLarge: {lineHeight: 26}, bodyMedium: {lineHeight: 22}}),
  motion: {stiffness: 110, damping: 15, mass: 1.2, curtainMs: 640},
};
export default look;
