import type {IdentityLook} from '../identity';
import {emphasized, scaled, T} from '../identity-helpers';

/** The Beard and Blade Lab look: shape scale, type, hero, shapes, wording and motion. Data only. */
const look: IdentityLook = {
  shape: scaled(0.5, 8), hero: 'shelf', shapes: ['pixelTriangle', 'triangle', 'pentagon'], language: 'Technical and exact', look: 'Cypress, mono numerals, spec-sheet menus',
  typescale: T({...emphasized('titleMedium', 'titleSmall', 'headlineSmall'), labelSmall: {letterSpacing: 0.8}, labelMedium: {letterSpacing: 0.8}}),
  motion: {stiffness: 380, damping: 32, mass: 0.7, curtainMs: 300},
};
export default look;
