import {parseColor, compositeOver} from '../stateLayer-core.js';
import {resolveNamedColor} from './cssNamedColors.js';

/**
 * Black or white, whichever contrasts more with the swatch: the colour of the selected tick and the state layer.
 * Takes `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()` (#234: it used to take hex only, so an rgb() swatch
 * parsed as NaN and fell to white, invisible on a light swatch) and the CSS colour names (#296: a name parsed as
 * transparent black). A translucent swatch shows `surface` through it, so the ink is chosen for the swatch
 * composited over `surface` (opaque, default white), not for its colour channels alone (#296).
 */
export function inkFor(color, surface = '#ffffff') {
  const [r, g, b] = compositeOver(parseColor(resolveNamedColor(color)), parseColor(resolveNamedColor(surface)));
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#000000' : '#ffffff';
}
