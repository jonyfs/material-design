import type {IdentityLook} from '../identity';
import {emphasized, scaled, T} from '../identity-helpers';

/** The Neon Fade Studio look: shape scale, type, hero, shapes, wording and motion. Data only. */
const look: IdentityLook = {
  shape: scaled(1.5, 9999), hero: 'numerals', shapes: ['cookie6', 'burst', 'clover4', 'puffy'], language: 'Big and bouncy', look: 'Violet fade, huge time numerals, lowercase labels',
  typescale: T({...emphasized('displaySmall', 'headlineSmall', 'titleMedium'), displaySmall: {fontSize: 44, lineHeight: 48, fontWeight: '700', letterSpacing: -1}, labelLarge: {textTransform: 'lowercase', letterSpacing: -0.1}, labelMedium: {textTransform: 'lowercase', letterSpacing: -0.1}, titleSmall: {textTransform: 'lowercase', letterSpacing: -0.1}}),
  motion: {stiffness: 420, damping: 14, mass: 0.8, curtainMs: 360},
};
export default look;
