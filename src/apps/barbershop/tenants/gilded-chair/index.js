/* The Gilded Chair: one of the six Barber Suite tenants. Pure data (the registry is ../index.js). Invented, ASCII only. */
const {OPEN} = require('../helpers');

module.exports = {
  slug: 'gilded-chair', code: 'gc', name: 'The Gilded Chair', tagline: 'By appointment, never rushed', archetype: 'premium', city: 'Hallworth', tz: 'Europe/London', currency: 'GBP',
  operatingModel: 'team', plan: 'studio', clients: 110, chairs: 3, basins: 0,
  hours: OPEN([2, 3, 4, 5, 6], [600, 780], [840, 1140]),
  team: [
    ['Lucian', 'Ashworth', ['owner', 'barber'], 'owner_operator'], ['Percival', 'Dunmore', ['barber'], 'employee'], ['Adelaide', 'Crane', ['barber'], 'employee'], ['Thaddeus', 'Wren', ['barber'], 'employee'],
    ['Imogen', 'Hale', ['front_desk'], 'employee'],
  ],
  services: [['cut', 'Signature cut', 'hair', 60, 6500, 9500, 50, false, 0], ['ritual', 'Full ritual', 'combo', 120, 14000, 18000, 15, false, 0], ['shave', 'Hot shave', 'shave', 45, 7000, 7000, 15, false, 0], ['sculpt', 'Beard sculpt', 'beard', 45, 6000, 6000, 20, false, 0]],
  addons: [['Scalp treatment', 2500, 15], ['Eyebrow tidy', 1200, 0]],
  bundles: [],
  club: [['Gilded monthly', 12000, [['cut', 2]]], ['Gilded unlimited', 25000, [['cut', null], ['sculpt', null]]]],
  clubShareBps: 1400, recurrenceShareBps: 0,
  behavior: {intervalDays: 19, noShowBps: 300, cancelBps: 600, walkInBps: 0, addonBps: 2800, depositBps: 5000, peak: [15, 18], noticeBps: 9800},
  policy: {freeCancelHours: 24, feeKind: 'percent', feeValue: 5000, oldFeeValue: 5000, depositMaxPercent: 50},
  productAttachBps: 4500, productsPerBarberDayX100: 50,
  theme: {themeSlug: null, seed: '#8A6D2F', variant: 'neutral', shapeLanguage: 'sharp', radii: ['none', 'extraSmall'], shapes: ['diamond', 'gem', 'slanted'], typeEmphasis: 'headlineLarge regular, uppercase labelSmall, generous leading', imagery: 'thin gold rules, diamond monogram', hero: 'centered monogram, whitespace, one oversized numeral', motion: 'slow'},
};
