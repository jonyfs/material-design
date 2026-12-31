import {inkFor} from '../forms/swatchInk.js';

/**
 * Black or white, whichever contrasts more with a fill: at least 4.5:1 on any opaque one. For text on a brand's raw
 * seed colour, which no colour role of the scheme is made for. Takes hex, `rgb()`, `rgba()` and CSS colour names.
 */
export function crestInk(seed) {
  return inkFor(seed).toUpperCase();
}
