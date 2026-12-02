/* Studio Nine Unisex: one of the six Barber Suite tenants. Pure data (the registry is ../index.js). Invented, ASCII only. */
const {OPEN} = require('../helpers');

module.exports = {
  slug: 'studio-nine', code: 's9', name: 'Studio Nine Unisex', tagline: 'Cut, colour, care', archetype: 'studio', city: 'Southport', tz: 'Australia/Sydney', currency: 'AUD',
  operatingModel: 'team', plan: 'studio', clients: 130, chairs: 5, basins: 2,
  hours: OPEN([0, 2, 3, 4, 5, 6], [540, 780], [840, 1140]),
  team: [
    ['Odette', 'Marlowe', ['owner', 'barber'], 'owner_operator'], ['Celeste', 'Park', ['barber'], 'employee'], ['Ravi', 'Montague', ['barber'], 'employee'], ['Ingrid', 'Sol', ['barber'], 'employee'], ['Tamsin', 'Holt', ['barber'], 'employee'],
    ['Yuki', 'Farrow', ['manager'], 'employee'], ['Bram', 'Castellan', ['front_desk'], 'employee'],
  ],
  services: [['style', 'Cut and style', 'hair', 60, 5500, 5500, 35, true, 0], ['colour', 'Colour', 'colour', 150, 9000, 18000, 20, true, 30], ['treat', 'Treatment', 'care', 45, 4500, 4500, 15, true, 0], ['blow', 'Blow dry', 'hair', 30, 3000, 3000, 15, true, 0], ['touch', 'Colour touch-up', 'colour', 90, 7500, 7500, 15, true, 30]],
  addons: [['Gloss', 2000, 15], ['Scalp massage', 1200, 0]],
  bundles: [],
  club: [['Studio care', 9500, [['treat', 1], ['blow', 2]]], ['Studio colour', 18000, [['touch', 1]]]],
  clubShareBps: 1000, recurrenceShareBps: 1200,
  behavior: {intervalDays: 19, noShowBps: 700, cancelBps: 900, walkInBps: 1000, addonBps: 2400, depositBps: 0, peak: [10, 15], noticeBps: 9500},
  policy: {freeCancelHours: 24, feeKind: 'percent', feeValue: 5000, oldFeeValue: 5000, depositMaxPercent: 50},
  productAttachBps: 3500, productsPerBarberDayX100: 40,
  theme: {themeSlug: null, seed: '#E0527A', variant: 'expressive', shapeLanguage: 'organic', radii: ['large', 'extraLarge'], shapes: ['squircle', 'oval', 'puffy', 'cookie9', 'clamShell'], typeEmphasis: 'headlineMedium emphasized, airy', imagery: 'overlapping tonal blobs, swatch strips', hero: 'collage of overlapping shapes, categories as big shape tiles', motion: 'fluid'},
};
