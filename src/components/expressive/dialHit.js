/* Ring radii as a share of the dial width. 12-hour and minute faces: 100dp of 256. 24-hour face: 104dp and 56dp,
 * 48dp apart, so at the full 256dp dial each outer number answers over 48dp (24dp to the dial's edge, 24dp to the
 * boundary between the rings). The inner circle is short: its neighbours are 29dp apart. A narrower dial scales
 * both down. */
export const OUTER_12 = 0.390625;
export const OUTER_24 = 0.40625;
export const INNER_24 = 0.21875;

/**
 * Which dial number a press on the TimePicker's touch surface answers, as an index 0..11 (tick i sits at
 * i*30 - 90 degrees, 12 o'clock first), or -1 for no number.
 *
 * A press answers the nearest tick only inside the ring band the ticks sit on (their centres are at 39.0625%
 * of the dial width). The band runs from 24dp inside those centres to the dial's edge, so each number answers
 * over at least 48dp at the full 256dp dial. Further in, no tick is "nearest" in any useful sense: at the centre
 * all twelve are equidistant, so a plain nearest search would pick one by floating-point noise (the centre press
 * then changed the value to an arbitrary number). Coordinates that are not finite numbers answer nothing.
 *
 * @param {number} width the dial's measured width in px (0 before layout)
 * @param {number} x press x, relative to the dial
 * @param {number} y press y, relative to the dial
 * @returns {number} the tick index, or -1
 */
export function dialTickAt(width, x, y) {
  if (!(width > 0) || !Number.isFinite(x) || !Number.isFinite(y)) return -1;
  const R = width * OUTER_12;
  const r = Math.hypot(x - width / 2, y - width / 2);
  if (r > width / 2 || r < R - 24) return -1;
  return nearestOnRing(width, R, x, y);
}

/**
 * The same for the 24-hour face, which has two rings of numbers: 00-11 outside, 12-23 inside, both starting at
 * 12 o'clock. The ring is chosen by distance from the centre (the boundary is halfway between the two), then the
 * nearest number on it. The centre still answers nothing.
 *
 * @param {number} width the dial's measured width in px (0 before layout)
 * @param {number} x press x, relative to the dial
 * @param {number} y press y, relative to the dial
 * @returns {number} the hour 0..23, or -1
 */
export function dialHourAt(width, x, y) {
  if (!(width > 0) || !Number.isFinite(x) || !Number.isFinite(y)) return -1;
  const outer = width * OUTER_24;
  const inner = width * INNER_24;
  const r = Math.hypot(x - width / 2, y - width / 2);
  if (r > width / 2 || r < inner - 20) return -1; // outward, the outer numbers reach the dial's edge
  return r > (outer + inner) / 2 ? nearestOnRing(width, outer, x, y) : 12 + nearestOnRing(width, inner, x, y);
}

/**
 * Where on the dial a press landed, for `dialTickAt` and `dialHourAt`. A native press carries `locationX` and
 * `locationY`. On the web, react-native-web passes the DOM click, which has neither, so the point is read from
 * `clientX`/`clientY`, in the dial's own coordinates: an ancestor may rotate or scale it. The centre of an element's
 * bounding box stays its centre under any such transform, so the centres of the surface and of the numbers at
 * 12 and 3 o'clock give both axes on screen (the numbers are in the DOM in clock order, the outer ring first). Without those numbers the surface's box is used (and that box's
 * width, so a scaled dial stays in proportion). A dial drawn with no area answers no point.
 *
 * @param {{locationX?: number, locationY?: number, clientX?: number, clientY?: number}} event the native event
 * @param {any} surface the pressed element (the event's `currentTarget`), read only on the web
 * @param {number} width the dial's measured width
 * @param {number} [radius] the outer ring's radius as a share of the width, where the numbers at 12 and 3 sit
 * @returns {{width: number, x: number, y: number}}
 */
export function dialPressPoint(event, surface, width, radius = OUTER_12) {
  if (Number.isFinite(event.locationX) && Number.isFinite(event.locationY)) {
    return {width, x: Number(event.locationX), y: Number(event.locationY)};
  }
  const box = surface?.getBoundingClientRect?.();
  if (!box) return {width, x: NaN, y: NaN};
  const own = Number(surface.offsetWidth);
  const ticks = surface.parentElement?.querySelectorAll?.('[data-md-dial-tick]');
  if (!(own > 0) || !ticks?.[3]) return {width: box.width, x: Number(event.clientX) - box.left, y: Number(event.clientY) - box.top};
  const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  const [cx, cy] = centre(box);
  const [tx, ty] = centre(ticks[0].getBoundingClientRect()); // local (0, -R)
  const [rx, ry] = centre(ticks[3].getBoundingClientRect()); // local (R, 0)
  const ux = cx - tx, uy = cy - ty; // on screen, the local step (0, R)
  const vx = rx - cx, vy = ry - cy; // and (R, 0)
  const det = vx * uy - vy * ux;
  if (!det) return {width: own, x: NaN, y: NaN};
  const dx = Number(event.clientX) - cx, dy = Number(event.clientY) - cy;
  const R = own * radius;
  return {width: own, x: own / 2 + (dx * uy - dy * ux) / det * R, y: own / 2 + (vx * dy - vy * dx) / det * R};
}

function nearestOnRing(width, R, x, y) {
  const c = width / 2;
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * Math.PI / 180;
    const d = (c + Math.cos(a) * R - x) ** 2 + (c + Math.sin(a) * R - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}
