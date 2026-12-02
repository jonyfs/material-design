/* Neon Fade Studio: one of the six Barber Suite tenants. Pure data (the registry is ../index.js). Invented, ASCII only. */
const {OPEN} = require('../helpers');

module.exports = {
  slug: 'neon-fade', code: 'nf', name: 'Neon Fade Studio', tagline: 'Fresh every week', archetype: 'urban', city: 'Eastgate', tz: 'America/Chicago', currency: 'USD',
  operatingModel: 'team', plan: 'studio', clients: 230, chairs: 5, basins: 0,
  hours: OPEN([1, 2, 3, 4, 5, 6], [600, 780], [810, 1260]),
  team: [
    ['Dara', 'Kessler', ['owner', 'barber'], 'owner_operator'], ['Jax', 'Moreno', ['barber'], 'employee'], ['Kiko', 'Vale', ['barber'], 'employee'], ['Remy', 'Osei', ['barber'], 'employee'], ['Nova', 'Lindgren', ['barber'], 'employee'],
    ['Sasha', 'Bright', ['manager'], 'employee'], ['Pip', 'Alvarez', ['front_desk'], 'employee'],
  ],
  services: [['fade', 'Skin fade', 'hair', 45, 4500, 6000, 35, false, 0], ['design', 'Fade and design', 'hair', 60, 5500, 6500, 14, false, 0], ['cut', 'Cut', 'hair', 30, 3500, 3500, 25, false, 0], ['colour', 'Colour', 'colour', 90, 6500, 6500, 8, false, 30], ['lineup', 'Beard lineup', 'beard', 30, 2000, 2000, 18, false, 0]],
  addons: [['Design', 1500, 15], ['Brow shape', 800, 0]],
  bundles: [],
  club: [['Fade pass', 9000, [['fade', 2]]], ['Fade unlimited', 15000, [['fade', null]]]],
  clubShareBps: 900, recurrenceShareBps: 0,
  behavior: {intervalDays: 14, noShowBps: 1100, cancelBps: 1000, walkInBps: 2500, addonBps: 2600, depositBps: 2500, peak: [17, 21], noticeBps: 9500},
  policy: {freeCancelHours: 12, feeKind: 'percent', feeValue: 5000, oldFeeValue: 5000, depositMaxPercent: 50},
  productAttachBps: 2500, productsPerBarberDayX100: 35,
  theme: {themeSlug: null, seed: '#6D3FE0', variant: 'vibrant', shapeLanguage: 'bold', radii: ['extraLargeIncreased', 'full'], shapes: ['cookie6', 'burst', 'clover4', 'puffy'], typeEmphasis: 'big displaySmall numerals, lowercase labels, tight tracking', imagery: 'tertiary fade gradients, burst stickers', hero: 'full bleed gradient with big time numerals', motion: 'snappy'},
};
