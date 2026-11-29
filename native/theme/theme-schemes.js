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

import _iris from './schemes/iris.js';
import _azure from './schemes/azure.js';
import _cerulean from './schemes/cerulean.js';
import _cyanite from './schemes/cyanite.js';
import _bluebell from './schemes/bluebell.js';
import _sodalite from './schemes/sodalite.js';
import _spinnaker from './schemes/spinnaker.js';
import _meridian from './schemes/meridian.js';
import _damselfly from './schemes/damselfly.js';
import _viridian from './schemes/viridian.js';
import _marlin from './schemes/marlin.js';
import _kingfisher from './schemes/kingfisher.js';
import _cypress from './schemes/cypress.js';
import _glacier from './schemes/glacier.js';
import _vermilion from './schemes/vermilion.js';
import _wisteria from './schemes/wisteria.js';
import _skylark from './schemes/skylark.js';
import _malachite from './schemes/malachite.js';
import _woad from './schemes/woad.js';
import _lagoon from './schemes/lagoon.js';
import _jade from './schemes/jade.js';
import _ultraviolet from './schemes/ultraviolet.js';
import _amber from './schemes/amber.js';
import _regatta from './schemes/regatta.js';
import _azurite from './schemes/azurite.js';
import _chicory from './schemes/chicory.js';
import _aqua from './schemes/aqua.js';
import _deepwater from './schemes/deepwater.js';
import _porcelain from './schemes/porcelain.js';
import _lapis from './schemes/lapis.js';
import _obsidian from './schemes/obsidian.js';
import _coral from './schemes/coral.js';
import _crimson from './schemes/crimson.js';
import _emerald from './schemes/emerald.js';
import _scarlet from './schemes/scarlet.js';
import _periwinkle from './schemes/periwinkle.js';
import _cobalt from './schemes/cobalt.js';
import _bluestone from './schemes/bluestone.js';
import _citron from './schemes/citron.js';
import _gentian from './schemes/gentian.js';
import _lime from './schemes/lime.js';
import _carmine from './schemes/carmine.js';
import _cardinal from './schemes/cardinal.js';
import _ensign from './schemes/ensign.js';
import _baltic from './schemes/baltic.js';
import _brick from './schemes/brick.js';
import _amethyst from './schemes/amethyst.js';
import _frost from './schemes/frost.js';
import _celadon from './schemes/celadon.js';
import _delft from './schemes/delft.js';
import _curacao from './schemes/curacao.js';
import _graphite from './schemes/graphite.js';
import _aquamarine from './schemes/aquamarine.js';
import _adriatic from './schemes/adriatic.js';
import _sapphire from './schemes/sapphire.js';
import _lazurite from './schemes/lazurite.js';
import _zenith from './schemes/zenith.js';
import _larkspur from './schemes/larkspur.js';
import _faience from './schemes/faience.js';
import _cadet from './schemes/cadet.js';
import _prussian from './schemes/prussian.js';
import _zaffre from './schemes/zaffre.js';
import _bluejay from './schemes/bluejay.js';
import _voltaic from './schemes/voltaic.js';
import _verdant from './schemes/verdant.js';
import _mulberry from './schemes/mulberry.js';
import _halite from './schemes/halite.js';
import _chlorophyll from './schemes/chlorophyll.js';
import _halcyon from './schemes/halcyon.js';
import _aubergine from './schemes/aubergine.js';
import _salmon from './schemes/salmon.js';
import _tangerine from './schemes/tangerine.js';
import _aster from './schemes/aster.js';
import _apricot from './schemes/apricot.js';
import _heliotrope from './schemes/heliotrope.js';
import _saffron from './schemes/saffron.js';
import _meadow from './schemes/meadow.js';
import _indigo_bunting from './schemes/indigo-bunting.js';
import _thistle from './schemes/thistle.js';
import _ember from './schemes/ember.js';
import _marigold from './schemes/marigold.js';
import _cinnabar from './schemes/cinnabar.js';
import _turquoise from './schemes/turquoise.js';
import _fuchsia from './schemes/fuchsia.js';
import _persimmon from './schemes/persimmon.js';
import _abyssal from './schemes/abyssal.js';
import _bluewood from './schemes/bluewood.js';
import _blush from './schemes/blush.js';
import _indanthrene from './schemes/indanthrene.js';
import _halogen from './schemes/halogen.js';
import _anthracite from './schemes/anthracite.js';
import _fjord from './schemes/fjord.js';
import _mediterranean from './schemes/mediterranean.js';
import _midnight from './schemes/midnight.js';
import _stratus from './schemes/stratus.js';
import _admiral from './schemes/admiral.js';
import _denim from './schemes/denim.js';
import _hydrangea from './schemes/hydrangea.js';
import _fern from './schemes/fern.js';
import _tanzanite from './schemes/tanzanite.js';
import _futurist from './schemes/futurist.js';
import _barbershop from './schemes/barbershop.js';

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
