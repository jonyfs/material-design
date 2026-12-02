/* Corner Cuts and Co: one of the six Barber Suite tenants. Pure data (the registry is ../index.js). Invented, ASCII only. */
const {OPEN} = require('../helpers');

module.exports = {
  slug: 'corner-cuts', code: 'cc', name: 'Corner Cuts and Co', tagline: 'Everyone is family here', archetype: 'family', city: 'Westbrook', tz: 'America/Toronto', currency: 'CAD',
  operatingModel: 'solo', plan: 'team', clients: 150, chairs: 3, basins: 0,
  hours: { ...OPEN([1, 2, 3, 4, 5], [480, 720], [765, 1020]), ...OPEN([6], [480, 840]) },
  team: [['Marisol', 'Tran', ['owner', 'barber'], 'owner_operator'], ['Benji', 'Aarons', ['barber'], 'employee'], ['Priya', 'Lindholm', ['barber'], 'employee']],
  services: [['cut', 'Cut', 'hair', 30, 2200, 3200, 40, false, 0], ['kids', 'Kids cut', 'hair', 30, 1800, 1800, 30, false, 0], ['combo', 'Cut and beard', 'combo', 45, 3800, 3800, 10, false, 0], ['senior', 'Senior cut', 'hair', 30, 2000, 2000, 10, false, 0]],
  addons: [['Neck shave', 500, 0], ['Wash', 700, 15]],
  bundles: [['Five cuts', 'cut', 5, 10000, 240]],
  club: [['Family monthly', 6500, [['cut', 3]]]],
  clubShareBps: 700, recurrenceShareBps: 1400,
  behavior: {intervalDays: 17, noShowBps: 700, cancelBps: 900, walkInBps: 1200, addonBps: 1800, depositBps: 0, peak: [15, 18], noticeBps: 9500},
  policy: {freeCancelHours: 12, feeKind: 'fixed', feeValue: 800, oldFeeValue: 800, depositMaxPercent: 50},
  productAttachBps: 1500, productsPerBarberDayX100: 25,
  theme: {themeSlug: null, seed: '#2E9E6B', variant: 'fruitSalad', shapeLanguage: 'soft', radii: ['large', 'extraLarge'], shapes: ['flower', 'clover8', 'softBurst', 'bun', 'sunny'], typeEmphasis: 'titleLarge emphasized, sentence case, bodyLarge base', imagery: 'sticker shape avatars, tonal chip rainbow', hero: 'big friendly greeting, book the usual, standing appointment strip', motion: 'bouncy'},
};
