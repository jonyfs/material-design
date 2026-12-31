import {inkFor} from '../forms/swatchInk.js';
import {resolveNamedColor} from '../forms/cssNamedColors.js';
import {parseColor} from '../stateLayer-core.js';

/* What `parseColor` reads. It takes any other string's numbers for channels, or finds none. */
const READABLE = /^(#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$|rgba?\()/i;

/**
 * Black or white, whichever contrasts more with a fill: at least 4.5:1 on any opaque one. For text on a brand's raw
 * seed colour, which no colour role of the scheme is made for. Takes hex, `rgb()`, `rgba()` and CSS colour names; a
 * seed that cannot be read (`var()`, `hsl()`, `transparent`) gets white.
 */
export function crestInk(seed) {
  const colour = String(resolveNamedColor(seed)).trim();
  if (!READABLE.test(colour) || !parseColor(colour)[3]) return '#FFFFFF';
  return inkFor(colour).toUpperCase();
}
