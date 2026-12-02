import type {IdentityLook} from '../identity';
import {emphasized, scaled, T} from '../identity-helpers';

/** The Corner Cuts and Co look: shape scale, type, hero, shapes, wording and motion. Data only. */
const look: IdentityLook = {
  shape: scaled(1.25, 9999), hero: 'greeting', shapes: ['flower', 'clover8', 'softBurst', 'bun', 'sunny'], language: 'Soft and friendly', look: 'Green and sunny, sticker shapes, a bigger base size',
  typescale: T({...emphasized('titleLarge', 'titleMedium', 'headlineSmall'), bodyMedium: {fontSize: 16, lineHeight: 24}, bodySmall: {fontSize: 14, lineHeight: 20}, labelLarge: {fontSize: 15}}),
  motion: {stiffness: 300, damping: 12, mass: 0.9, curtainMs: 420},
};
export default look;
