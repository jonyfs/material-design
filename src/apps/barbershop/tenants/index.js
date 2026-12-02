/*
 * The six Barber Suite tenants. Pure data: names, cities, time zones, currencies, hours, services, prices (integer minor
 * units), teams and behaviour knobs for the generator. The `theme` block is DATA only: the UI applies it in a later change.
 * Everything is invented; ASCII only; no currency symbol anywhere (formatting happens at render time through Intl).
 */
const iv = (a, b) => ({startMin: a, endMin: b});
const OPEN = (days, ...intervals) => Object.fromEntries(days.map((d) => [d, intervals.map(([a, b]) => iv(a, b))]));

/** Service row: [key, name, category, durationMin, minCents, maxCents, weight, needsBasin, waitMin] */
const TENANTS = [
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
  {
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
  },
];

/** Invented, ASCII-only name pools. Combined and de-duplicated per tenant by the generator. */
const FIRST_NAMES = ['Amara', 'Bastian', 'Cora', 'Dmitri', 'Elio', 'Fatima', 'Gael', 'Hana', 'Idris', 'Juno', 'Kenji', 'Lior', 'Mina', 'Nolan', 'Orla', 'Pavel', 'Quinn', 'Rosa', 'Soren', 'Talia',
  'Ulrich', 'Vera', 'Wade', 'Xena', 'Yosef', 'Zelda', 'Arlo', 'Bea', 'Callum', 'Dahlia', 'Emre', 'Freya', 'Gus', 'Helena', 'Ivo', 'Jada', 'Kai', 'Lena', 'Milo', 'Nadia',
  'Otis', 'Petra', 'Rex', 'Sana', 'Tariq', 'Una', 'Viggo', 'Willa', 'Yara', 'Zane', 'Alder', 'Briar', 'Cato', 'Dessa', 'Ezra', 'Fenn', 'Greta', 'Hugo', 'Isla', 'Joss'];
const LAST_NAMES = ['Abbott', 'Brandvold', 'Castellan', 'Dunleavy', 'Eriksen', 'Fairweather', 'Galloway', 'Hartwell', 'Ibsen', 'Jessup', 'Kovacs', 'Lindqvist', 'Mercer', 'Nakashima', 'Okafor', 'Pemberton',
  'Quarles', 'Rosales', 'Sandoval', 'Thorne', 'Underhill', 'Valdez', 'Whitlock', 'Xavier', 'Yardley', 'Zimmer', 'Ashby', 'Blackwell', 'Crowe', 'Delacroix', 'Eastwood', 'Fontana',
  'Grayson', 'Holloway', 'Iverson', 'Jovanovic', 'Kessler', 'Lombardi', 'Maddox', 'Novak', 'Ortega', 'Prescott', 'Rutherford', 'Sinclair', 'Tidwell', 'Ulloa', 'Vandermeer', 'Wexler',
  'Yoder', 'Zielinski', 'Aldridge', 'Bellamy', 'Cardenas', 'Draper', 'Ellery', 'Fitzroy', 'Garrison', 'Hollis', 'Ingram', 'Jarrett'];
const PRODUCTS = [['Matte clay', 1800, 700, false], ['Strong pomade', 1900, 750, false], ['Beard oil', 2200, 800, false], ['Beard balm', 2000, 750, false], ['Daily shampoo', 1600, 600, false], ['Conditioner', 1600, 600, false],
  ['Sea salt spray', 1500, 500, false], ['Wooden comb', 800, 200, false], ['Boar brush', 2400, 900, false], ['Razor blades', 1200, 500, false], ['Neck strips', 0, 400, true], ['Surface spray', 0, 350, true], ['Fresh towels', 0, 300, true], ['Styling cape', 0, 900, true]];
const REVIEW_TEXT = {5: ['Great cut, exactly what I asked for.', 'Friendly and fast, will book again.', 'Best visit in years.', 'Clean work and a calm chair.'], 4: ['Good cut, a little wait.', 'Solid work, nice shop.', 'Happy with it.'], 3: ['It was fine.', 'Okay result, long wait.'], 2: ['Not what I asked for.', 'Rushed visit.'], 1: ['Late start and a poor cut.', 'Would not return.']};
const NOTE_TEXT = ['Likes a number two on the sides.', 'Prefers a quiet chair.', 'Sensitive skin, no hot towel.', 'Brings a photo for reference.', 'Allergic to a common aftershave.', 'Always books the first slot.', 'Wants the usual.', 'Likes to chat about football.'];
const HOLIDAYS = [['01-01', 'New year closure'], ['02-16', 'Founders day'], ['03-20', 'Spring closure'], ['04-03', 'Spring holiday'], ['05-25', 'Memorial closure'], ['07-04', 'Midsummer closure'], ['09-07', 'Harvest day'], ['12-25', 'Winter holiday'], ['12-31', 'Year end closure']];

const bySlug = (slug) => TENANTS.find((t) => t.slug === slug);
module.exports = {TENANTS, FIRST_NAMES, LAST_NAMES, PRODUCTS, REVIEW_TEXT, NOTE_TEXT, HOLIDAYS, bySlug, SLUGS: TENANTS.map((t) => t.slug)};
