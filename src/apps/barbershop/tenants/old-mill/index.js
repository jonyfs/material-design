/* Old Mill Barbers: one of the six Barber Suite tenants. Pure data (the registry is ../index.js). Invented, ASCII only. */
const {OPEN} = require('../helpers');

module.exports = {
  slug: 'old-mill', code: 'om', name: 'Old Mill Barbers', tagline: 'Sharp since 1962', archetype: 'classic', city: 'Millbrook', tz: 'America/New_York', currency: 'USD',
  operatingModel: 'team', plan: 'team', clients: 160, chairs: 4, basins: 0,
  hours: OPEN([2, 3, 4, 5, 6], [540, 750], [810, 1080]),
  team: [
    ['Gideon', 'Marsh', ['owner', 'barber'], 'owner_operator'], ['Tobias', 'Reed', ['barber'], 'employee'], ['Calder', 'Finn', ['barber'], 'employee'], ['Wendell', 'Ash', ['barber'], 'employee'],
  ],
  services: [['cut', 'Classic cut', 'hair', 30, 3200, 4500, 45, false, 0], ['shave', 'Razor shave', 'shave', 30, 3500, 3500, 18, false, 0], ['beard', 'Beard trim', 'beard', 30, 2500, 2500, 15, false, 0], ['combo', 'Cut and beard', 'combo', 60, 5800, 6800, 22, false, 0]],
  addons: [['Hot towel', 800, 0], ['Scalp massage', 1000, 15]],
  bundles: [['Three shaves', 'shave', 3, 9000, 180]],
  club: [['Monthly classic', 6500, [['cut', 2]]]],
  clubShareBps: 700, recurrenceShareBps: 0,
  behavior: {intervalDays: 21, noShowBps: 700, cancelBps: 900, walkInBps: 3500, addonBps: 2200, depositBps: 0, peak: [16, 19], noticeBps: 9500},
  policy: {freeCancelHours: 12, feeKind: 'fixed', feeValue: 1000, oldFeeValue: 800, depositMaxPercent: 50},
  productAttachBps: 3500, productsPerBarberDayX100: 35,
  theme: {themeSlug: 'barbershop', seed: '#A87334', variant: 'tonalSpot', shapeLanguage: 'classic', radii: ['small', 'medium'], shapes: ['square', 'squircle', 'arch'], typeEmphasis: 'headlineMedium emphasized, caps labels, wide tracking', imagery: 'barber pole band, arch crest', hero: 'left masthead over striped band, services as menu board', motion: 'calm'},
};
