import {parseColor} from '../stateLayer-core.js';

/**
 * Black or white, whichever contrasts more with the swatch: the colour of the selected tick and the state layer.
 * Takes `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` and `rgba()` (#234: it used to take hex only, so an rgb() swatch
 * parsed as NaN and fell to white, invisible on a light swatch). Named colours are not supported.
 */
export function inkFor(color) {
  const [r, g, b] = parseColor(color);
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#000000' : '#ffffff';
}
