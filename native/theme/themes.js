/**
 * Scheme metadata — names, palette-character labels, groups, seeds.
 *
 * Names are invented and describe the palette's own character; `company` carries the hue family
 * rather than any external origin. No outside brand is named or implied. Names are also checked to
 * stay distinct beyond a five-character prefix, so a hundred-item picker can be read by name — two
 * spellings of the same mineral are technically distinct strings and useless in a dropdown. Hue
 * labels are kept short enough to wrap beside the seed without pushing it out of a preview tile.
 *
 * `themeGroups` covers the palette catalogue only. Entries with a `layer` field (currently the
 * futurist layer) are separate design layers rather than palette choices: they ship a scope in their
 * own stylesheet and a matching native scheme, and a palette picker should not offer them alongside
 * the rest.
 *
 * On the web a theme is a CSS scope (`[data-theme="periwinkle"]`) and the cascade does the work. React
 * Native has no cascade, so a theme is an object handed down through context:
 * `<ThemeProvider theme="periwinkle" mode="dark">`. Same values, different delivery.
 *
 * The colour data lives in theme-schemes.js. Import `themeMeta`/`themeGroups` for a picker and you
 * get the labels without pulling every scheme into the bundle.
 */

export const themeMeta = {
  'iris': {name: "Iris", company: "Mid purple", group: "Purples & violets", seed: "#6750A4"},
  'azure': {name: "Azure", company: "Vivid blue", group: "Blues", seed: "#007AFF"},
  'cerulean': {name: "Cerulean", company: "Mid blue", group: "Blues", seed: "#0F6CBD"},
  'cyanite': {name: "Cyanite", company: "Electric blue", group: "Blues", seed: "#0F62FE"},
  'bluebell': {name: "Bluebell", company: "Mid blue", group: "Blues", seed: "#1473E6"},
  'sodalite': {name: "Sodalite", company: "Light blue", group: "Blues", seed: "#276EF1"},
  'spinnaker': {name: "Woad", company: "Mid blue", group: "Blues", seed: "#0969DA"},
  'meridian': {name: "Meridian", company: "Intense blue", group: "Blues", seed: "#0866FF"},
  'damselfly': {name: "Damselfly", company: "Mid blue", group: "Blues", seed: "#0176D3"},
  'viridian': {name: "Viridian", company: "Dark green", group: "Greens & teals", seed: "#008060"},
  'marlin': {name: "Marlin", company: "Deep blue", group: "Blues", seed: "#0052CC"},
  'kingfisher': {name: "Kingfisher", company: "Vivid blue", group: "Blues", seed: "#1677FF"},
  'cypress': {name: "Cypress", company: "Petrol green", group: "Greens & teals", seed: "#17494D"},
  'glacier': {name: "Glacier", company: "Mid blue", group: "Blues", seed: "#0079B8"},
  'vermilion': {name: "Vermilion", company: "Pure red", group: "Reds & corals", seed: "#EE0000"},
  'wisteria': {name: "Wisteria", company: "Soft purple", group: "Purples & violets", seed: "#6666C4"},
  'skylark': {name: "Skylark", company: "Vivid blue", group: "Blues", seed: "#0770E3"},
  'malachite': {name: "Malachite", company: "Sea green", group: "Greens & teals", seed: "#00A991"},
  'woad': {name: "Indigo", company: "Electric blue", group: "Blues", seed: "#0B5FFF"},
  'lagoon': {name: "Lagoon", company: "Mid blue", group: "Blues", seed: "#0077CC"},
  'jade': {name: "Jade", company: "Jade green", group: "Greens & teals", seed: "#01A982"},
  'ultraviolet': {name: "Ultraviolet", company: "Electric purple", group: "Purples & violets", seed: "#5C4EE5"},
  'amber': {name: "Amber", company: "Amber orange", group: "Ambers & ochres", seed: "#FF9900"},
  'regatta': {name: "Ensign", company: "Mid blue", group: "Blues", seed: "#0875E1"},
  'azurite': {name: "Azurite", company: "Intense blue", group: "Blues", seed: "#0263E0"},
  'chicory': {name: "Chicory", company: "Mid blue", group: "Blues", seed: "#2765CF"},
  'aqua': {name: "Aqua", company: "Vivid cyan", group: "Greens & teals", seed: "#00BCEB"},
  'deepwater': {name: "Deepwater", company: "Deep blue", group: "Blues", seed: "#1F49E0"},
  'porcelain': {name: "Porcelain", company: "Mid blue", group: "Blues", seed: "#0A6ED1"},
  'lapis': {name: "Lapis", company: "Violet blue", group: "Purples & violets", seed: "#3A57E8"},
  'obsidian': {name: "Obsidian", company: "Black", group: "Deep neutrals", seed: "#000000"},
  'coral': {name: "Coral", company: "Coral pink", group: "Reds & corals", seed: "#FF385C"},
  'crimson': {name: "Crimson", company: "Pure red", group: "Reds & corals", seed: "#E60023"},
  'emerald': {name: "Emerald", company: "Vivid green", group: "Greens & teals", seed: "#1DB954"},
  'scarlet': {name: "Scarlet", company: "Dark red", group: "Reds & corals", seed: "#E50914"},
  'periwinkle': {name: "Periwinkle", company: "Blue purple", group: "Purples & violets", seed: "#635BFF"},
  'cobalt': {name: "Cobalt", company: "Electric blue", group: "Blues", seed: "#0061FF"},
  'bluestone': {name: "Bluestone", company: "Mid blue", group: "Blues", seed: "#0A66C2"},
  'citron': {name: "Citron", company: "Vivid yellow", group: "Ambers & ochres", seed: "#FFE01B"},
  'gentian': {name: "Gentian", company: "Violet blue", group: "Blues", seed: "#236CFF"},
  'lime': {name: "Chartreuse", company: "Lime green", group: "Greens & teals", seed: "#9FE870"},
  'carmine': {name: "Carmine", company: "Wine red", group: "Reds & corals", seed: "#BB0A30"},
  'cardinal': {name: "Cardinal", company: "Pure red", group: "Reds & corals", seed: "#D5001C"},
  'ensign': {name: "Pennant", company: "Mid blue", group: "Blues", seed: "#1D70B8"},
  'baltic': {name: "Baltic", company: "Deep blue", group: "Blues", seed: "#005EA2"},
  'brick': {name: "Brick", company: "Earth red", group: "Reds & corals", seed: "#BB1919"},
  'amethyst': {name: "Amethyst", company: "Mid purple", group: "Purples & violets", seed: "#7952B3"},
  'frost': {name: "Frost", company: "Sky blue", group: "Blues", seed: "#0EA5E9"},
  'celadon': {name: "Celadon", company: "Petrol green", group: "Greens & teals", seed: "#319795"},
  'delft': {name: "Delft", company: "Violet blue", group: "Purples & violets", seed: "#3E63DD"},
  'curacao': {name: "Curacao", company: "Light blue", group: "Blues", seed: "#228BE6"},
  'graphite': {name: "Graphite", company: "Near black", group: "Deep neutrals", seed: "#18181B"},
  'aquamarine': {name: "Aquamarine", company: "Vivid turquoise", group: "Greens & teals", seed: "#00D1B2"},
  'adriatic': {name: "Adriatic", company: "Mid blue", group: "Blues", seed: "#1779BA"},
  'sapphire': {name: "Sapphire", company: "Violet blue", group: "Purples & violets", seed: "#2D72D2"},
  'lazurite': {name: "Lazurite", company: "Violet blue", group: "Blues", seed: "#3366FF"},
  'zenith': {name: "Zenith", company: "Electric blue", group: "Blues", seed: "#006FEE"},
  'larkspur': {name: "Larkspur", company: "Blue purple", group: "Purples & violets", seed: "#3F51B5"},
  'faience': {name: "Delftware", company: "Mid blue", group: "Blues", seed: "#1867C0"},
  'cadet': {name: "Cadet", company: "Light blue", group: "Blues", seed: "#3880FF"},
  'prussian': {name: "Prussian", company: "Deep blue", group: "Blues", seed: "#1428A0"},
  'zaffre': {name: "Zaffre", company: "Electric blue", group: "Blues", seed: "#0052D9"},
  'bluejay': {name: "Bluejay", company: "Electric blue", group: "Blues", seed: "#165DFF"},
  'voltaic': {name: "Voltaic", company: "Electric blue", group: "Blues", seed: "#0064FA"},
  'verdant': {name: "Verdant", company: "Vivid green", group: "Greens & teals", seed: "#62D84E"},
  'mulberry': {name: "Mulberry", company: "Deep purple", group: "Purples & violets", seed: "#632CA6"},
  'halite': {name: "Halite", company: "Light cyan", group: "Greens & teals", seed: "#29B5E8"},
  'chlorophyll': {name: "Chlorophyll", company: "Neon green", group: "Greens & teals", seed: "#00ED64"},
  'halcyon': {name: "Halcyon", company: "Mid blue", group: "Blues", seed: "#007DC1"},
  'aubergine': {name: "Aubergine", company: "Deep purple", group: "Purples & violets", seed: "#4A154B"},
  'salmon': {name: "Salmon", company: "Soft red", group: "Reds & corals", seed: "#F06A6A"},
  'tangerine': {name: "Tangerine", company: "Vivid orange", group: "Ambers & ochres", seed: "#F24E1E"},
  'aster': {name: "Aster", company: "Light blue", group: "Blues", seed: "#1F8DED"},
  'apricot': {name: "Apricot", company: "Soft orange", group: "Ambers & ochres", seed: "#FF7A59"},
  'heliotrope': {name: "Heliotrope", company: "Blue purple", group: "Purples & violets", seed: "#5E6AD2"},
  'saffron': {name: "Saffron", company: "Amber orange", group: "Ambers & ochres", seed: "#F38020"},
  'meadow': {name: "Meadow", company: "Grass green", group: "Greens & teals", seed: "#58CC02"},
  'indigo-bunting': {name: "Bunting", company: "Blue purple", group: "Purples & violets", seed: "#5865F2"},
  'thistle': {name: "Thistle", company: "Vivid purple", group: "Purples & violets", seed: "#9146FF"},
  'ember': {name: "Ember", company: "Fire orange", group: "Reds & corals", seed: "#FF4500"},
  'marigold': {name: "Marigold", company: "Earth orange", group: "Ambers & ochres", seed: "#F1641E"},
  'cinnabar': {name: "Cinnabar", company: "Vivid red", group: "Reds & corals", seed: "#FF3008"},
  'turquoise': {name: "Turquoise", company: "Vivid turquoise", group: "Greens & teals", seed: "#00CCBC"},
  'fuchsia': {name: "Fuchsia", company: "Magenta", group: "Reds & corals", seed: "#FF00BF"},
  'persimmon': {name: "Persimmon", company: "Fire orange", group: "Ambers & ochres", seed: "#FC4C02"},
  'abyssal': {name: "Abyssal", company: "Night blue", group: "Deep neutrals", seed: "#003580"},
  'bluewood': {name: "Bluewood", company: "Mid blue", group: "Blues", seed: "#0058A3"},
  'blush': {name: "Blush", company: "Light pink", group: "Reds & corals", seed: "#FFA8CD"},
  'indanthrene': {name: "Indanthrene", company: "Electric blue", group: "Blues", seed: "#0052FF"},
  'halogen': {name: "Halogen", company: "Vivid blue", group: "Blues", seed: "#0075EB"},
  'anthracite': {name: "Anthracite", company: "Blue grey", group: "Deep neutrals", seed: "#26374A"},
  'fjord': {name: "Fjord", company: "Petrol blue", group: "Blues", seed: "#01689B"},
  'mediterranean': {name: "Mediterranean", company: "Mid blue", group: "Blues", seed: "#0066CC"},
  'midnight': {name: "Midnight", company: "Night blue", group: "Deep neutrals", seed: "#002664"},
  'stratus': {name: "Stratum", company: "Mid blue", group: "Blues", seed: "#005EB8"},
  'admiral': {name: "Admiral", company: "Deep blue", group: "Blues", seed: "#1351B4"},
  'denim': {name: "Denim", company: "Mid blue", group: "Blues", seed: "#1976D2"},
  'hydrangea': {name: "Hydrangea", company: "Light blue", group: "Blues", seed: "#409EFF"},
  'fern': {name: "Fern", company: "Fern green", group: "Greens & teals", seed: "#18A058"},
  'tanzanite': {name: "Tanzanite", company: "Electric purple", group: "Purples & violets", seed: "#570DF8"},
  'futurist': {name: "Futurist", company: "Neon cyan", group: "Futurist layer", seed: "#00E5FF", layer: "futurist"},
  'barbershop': {name: "Barbershop", company: "Deep brass", group: "Ambers & ochres", seed: "#A87334"},
};

export const themeGroups = ["Purples & violets","Blues","Greens & teals","Reds & corals","Ambers & ochres","Deep neutrals"];

export default themeMeta;
