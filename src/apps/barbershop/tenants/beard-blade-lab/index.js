/* Beard and Blade Lab: one of the six Barber Suite tenants. Pure data (the registry is ../index.js). Invented, ASCII only. */
const {OPEN} = require('../helpers');

module.exports = {
  slug: 'beard-blade-lab', code: 'bb', name: 'Beard and Blade Lab', tagline: 'Grown properly', archetype: 'specialist', city: 'Northhaven', tz: 'Europe/Berlin', currency: 'EUR',
  operatingModel: 'cooperative', plan: 'team', clients: 120, chairs: 4, basins: 0,
  hours: OPEN([2, 3, 4, 5, 6], [660, 840], [870, 1200]),
  team: [['Anselm', 'Voss', ['owner', 'barber'], 'owner_operator'], ['Matteo', 'Brandt', ['barber'], 'chair_renter'], ['Jonas', 'Eisler', ['barber'], 'chair_renter'], ['Katja', 'Roth', ['barber'], 'chair_renter']],
  services: [['sculpt', 'Beard sculpt', 'beard', 45, 3000, 5000, 35, false, 0], ['cut', 'Cut', 'hair', 30, 3500, 3500, 25, false, 0], ['shave', 'Hot shave', 'shave', 30, 3800, 3800, 15, false, 0], ['treat', 'Beard treatment', 'beard', 30, 2500, 2500, 10, false, 0], ['combo', 'Cut and beard', 'combo', 60, 6000, 7500, 15, false, 0]],
  addons: [['Treatment', 2500, 15], ['Beard oil finish', 900, 0]],
  bundles: [],
  club: [['Beard care', 8500, [['sculpt', 2]]], ['Beard care plus', 14000, [['sculpt', null], ['treat', 1]]]],
  clubShareBps: 1200, recurrenceShareBps: 0,
  behavior: {intervalDays: 15, noShowBps: 700, cancelBps: 900, walkInBps: 1500, addonBps: 4800, depositBps: 0, peak: [16, 19], noticeBps: 9500},
  policy: {freeCancelHours: 12, feeKind: 'fixed', feeValue: 1000, oldFeeValue: 1000, depositMaxPercent: 50},
  productAttachBps: 6000, productsPerBarberDayX100: 120, chairRentCents: 38000,
  theme: {themeSlug: 'cypress', seed: '#17494D', variant: 'fidelity', shapeLanguage: 'technical', radii: ['small'], shapes: ['pixelTriangle', 'triangle', 'pentagon'], typeEmphasis: 'mono numerals and SKUs, titleMedium emphasized', imagery: 'blueprint face outline, product shelf tiles', hero: 'product first shelf carousel, spec sheet menu', motion: 'precise'},
};
