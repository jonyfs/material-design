import type {IdentityLook} from '../identity';
import {emphasized, scaled, T} from '../identity-helpers';

/** The Old Mill Barbers look: shape scale, type, hero, shapes, wording and motion. Data only. */
const look: IdentityLook = {
  shape: scaled(0.5, 14), hero: 'masthead', shapes: ['square', 'squircle', 'arch'], language: 'Square and sturdy', look: 'Brass, caps labels, a barber pole band',
  typescale: T({...emphasized('headlineMedium', 'headlineSmall', 'titleLarge'), labelLarge: {textTransform: 'uppercase', letterSpacing: 1.2}, labelMedium: {textTransform: 'uppercase', letterSpacing: 1.4}, labelSmall: {textTransform: 'uppercase', letterSpacing: 1.6}}),
  motion: {stiffness: 160, damping: 26, mass: 1.1, curtainMs: 520},
};
export default look;
