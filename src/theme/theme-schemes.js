/**
 * Every scheme in one module, so a runtime picker can reach all of them.
 *
 * Each scheme lives in its own file under schemes/ and is re-exported here. Import a single scheme
 * directly when you know which one you need — this barrel pulls all of them into the bundle.
 *
 * Reach for this barrel only when the scheme is chosen at runtime from the full catalogue — a theme
 * picker, a preview gallery. `<ThemeProvider theme="periwinkle">` uses it, which is the convenience path.
 *
 * GENERATED from tokens/themes.json, which is the single source for BOTH the palette catalogue and the
 * separate design layers (entries carrying a `layer` field). The futurist layer was for a while a CSS
 * scope with no native counterpart, so every React component on a futurist page silently resolved to
 * the baseline dark palette; keeping one source is what stops that reopening on the next regen.
 */

import _iris from './schemes/iris';
import _azure from './schemes/azure';
import _cerulean from './schemes/cerulean';
import _cyanite from './schemes/cyanite';
import _bluebell from './schemes/bluebell';
import _sodalite from './schemes/sodalite';
import _spinnaker from './schemes/spinnaker';
import _meridian from './schemes/meridian';
import _damselfly from './schemes/damselfly';
import _viridian from './schemes/viridian';
import _marlin from './schemes/marlin';
import _kingfisher from './schemes/kingfisher';
import _cypress from './schemes/cypress';
import _glacier from './schemes/glacier';
import _vermilion from './schemes/vermilion';
import _wisteria from './schemes/wisteria';
import _skylark from './schemes/skylark';
import _malachite from './schemes/malachite';
import _woad from './schemes/woad';
import _lagoon from './schemes/lagoon';
import _jade from './schemes/jade';
import _ultraviolet from './schemes/ultraviolet';
import _amber from './schemes/amber';
import _regatta from './schemes/regatta';
import _azurite from './schemes/azurite';
import _chicory from './schemes/chicory';
import _aqua from './schemes/aqua';
import _deepwater from './schemes/deepwater';
import _porcelain from './schemes/porcelain';
import _lapis from './schemes/lapis';
import _obsidian from './schemes/obsidian';
import _coral from './schemes/coral';
import _crimson from './schemes/crimson';
import _emerald from './schemes/emerald';
import _scarlet from './schemes/scarlet';
import _periwinkle from './schemes/periwinkle';
import _cobalt from './schemes/cobalt';
import _bluestone from './schemes/bluestone';
import _citron from './schemes/citron';
import _gentian from './schemes/gentian';
import _lime from './schemes/lime';
import _carmine from './schemes/carmine';
import _cardinal from './schemes/cardinal';
import _ensign from './schemes/ensign';
import _baltic from './schemes/baltic';
import _brick from './schemes/brick';
import _amethyst from './schemes/amethyst';
import _frost from './schemes/frost';
import _celadon from './schemes/celadon';
import _delft from './schemes/delft';
import _curacao from './schemes/curacao';
import _graphite from './schemes/graphite';
import _aquamarine from './schemes/aquamarine';
import _adriatic from './schemes/adriatic';
import _sapphire from './schemes/sapphire';
import _lazurite from './schemes/lazurite';
import _zenith from './schemes/zenith';
import _larkspur from './schemes/larkspur';
import _faience from './schemes/faience';
import _cadet from './schemes/cadet';
import _prussian from './schemes/prussian';
import _zaffre from './schemes/zaffre';
import _bluejay from './schemes/bluejay';
import _voltaic from './schemes/voltaic';
import _verdant from './schemes/verdant';
import _mulberry from './schemes/mulberry';
import _halite from './schemes/halite';
import _chlorophyll from './schemes/chlorophyll';
import _halcyon from './schemes/halcyon';
import _aubergine from './schemes/aubergine';
import _salmon from './schemes/salmon';
import _tangerine from './schemes/tangerine';
import _aster from './schemes/aster';
import _apricot from './schemes/apricot';
import _heliotrope from './schemes/heliotrope';
import _saffron from './schemes/saffron';
import _meadow from './schemes/meadow';
import _indigo_bunting from './schemes/indigo-bunting';
import _thistle from './schemes/thistle';
import _ember from './schemes/ember';
import _marigold from './schemes/marigold';
import _cinnabar from './schemes/cinnabar';
import _turquoise from './schemes/turquoise';
import _fuchsia from './schemes/fuchsia';
import _persimmon from './schemes/persimmon';
import _abyssal from './schemes/abyssal';
import _bluewood from './schemes/bluewood';
import _blush from './schemes/blush';
import _indanthrene from './schemes/indanthrene';
import _halogen from './schemes/halogen';
import _anthracite from './schemes/anthracite';
import _fjord from './schemes/fjord';
import _mediterranean from './schemes/mediterranean';
import _midnight from './schemes/midnight';
import _stratus from './schemes/stratus';
import _admiral from './schemes/admiral';
import _denim from './schemes/denim';
import _hydrangea from './schemes/hydrangea';
import _fern from './schemes/fern';
import _tanzanite from './schemes/tanzanite';
import _futurist from './schemes/futurist';
import _barbershop from './schemes/barbershop';

export const schemes = {
  'iris': _iris,
  'azure': _azure,
  'cerulean': _cerulean,
  'cyanite': _cyanite,
  'bluebell': _bluebell,
  'sodalite': _sodalite,
  'spinnaker': _spinnaker,
  'meridian': _meridian,
  'damselfly': _damselfly,
  'viridian': _viridian,
  'marlin': _marlin,
  'kingfisher': _kingfisher,
  'cypress': _cypress,
  'glacier': _glacier,
  'vermilion': _vermilion,
  'wisteria': _wisteria,
  'skylark': _skylark,
  'malachite': _malachite,
  'woad': _woad,
  'lagoon': _lagoon,
  'jade': _jade,
  'ultraviolet': _ultraviolet,
  'amber': _amber,
  'regatta': _regatta,
  'azurite': _azurite,
  'chicory': _chicory,
  'aqua': _aqua,
  'deepwater': _deepwater,
  'porcelain': _porcelain,
  'lapis': _lapis,
  'obsidian': _obsidian,
  'coral': _coral,
  'crimson': _crimson,
  'emerald': _emerald,
  'scarlet': _scarlet,
  'periwinkle': _periwinkle,
  'cobalt': _cobalt,
  'bluestone': _bluestone,
  'citron': _citron,
  'gentian': _gentian,
  'lime': _lime,
  'carmine': _carmine,
  'cardinal': _cardinal,
  'ensign': _ensign,
  'baltic': _baltic,
  'brick': _brick,
  'amethyst': _amethyst,
  'frost': _frost,
  'celadon': _celadon,
  'delft': _delft,
  'curacao': _curacao,
  'graphite': _graphite,
  'aquamarine': _aquamarine,
  'adriatic': _adriatic,
  'sapphire': _sapphire,
  'lazurite': _lazurite,
  'zenith': _zenith,
  'larkspur': _larkspur,
  'faience': _faience,
  'cadet': _cadet,
  'prussian': _prussian,
  'zaffre': _zaffre,
  'bluejay': _bluejay,
  'voltaic': _voltaic,
  'verdant': _verdant,
  'mulberry': _mulberry,
  'halite': _halite,
  'chlorophyll': _chlorophyll,
  'halcyon': _halcyon,
  'aubergine': _aubergine,
  'salmon': _salmon,
  'tangerine': _tangerine,
  'aster': _aster,
  'apricot': _apricot,
  'heliotrope': _heliotrope,
  'saffron': _saffron,
  'meadow': _meadow,
  'indigo-bunting': _indigo_bunting,
  'thistle': _thistle,
  'ember': _ember,
  'marigold': _marigold,
  'cinnabar': _cinnabar,
  'turquoise': _turquoise,
  'fuchsia': _fuchsia,
  'persimmon': _persimmon,
  'abyssal': _abyssal,
  'bluewood': _bluewood,
  'blush': _blush,
  'indanthrene': _indanthrene,
  'halogen': _halogen,
  'anthracite': _anthracite,
  'fjord': _fjord,
  'mediterranean': _mediterranean,
  'midnight': _midnight,
  'stratus': _stratus,
  'admiral': _admiral,
  'denim': _denim,
  'hydrangea': _hydrangea,
  'fern': _fern,
  'tanzanite': _tanzanite,
  'futurist': _futurist,
  'barbershop': _barbershop,
};

export default schemes;
