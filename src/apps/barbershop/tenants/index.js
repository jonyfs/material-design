/*
 * The six Barber Suite tenants. Pure data: names, cities, time zones, currencies, hours, services, prices (integer minor
 * units), teams and behaviour knobs for the generator. The `theme` block is DATA only: the UI applies it in a later change.
 * Everything is invented; ASCII only; no currency symbol anywhere (formatting happens at render time through Intl).
 */
/** One module per shop (tenants/<slug>/index.js): the registry keeps the same order and the same exported shape. */
const TENANTS = [
  require('./old-mill'),
  require('./neon-fade'),
  require('./gilded-chair'),
  require('./corner-cuts'),
  require('./beard-blade-lab'),
  require('./studio-nine'),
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
