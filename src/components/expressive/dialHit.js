/**
 * Which dial number a press on the TimePicker's touch surface answers, as an index 0..11 (tick i sits at
 * i*30 - 90 degrees, 12 o'clock first), or -1 for no number.
 *
 * A press answers the nearest tick only inside the ring band the ticks sit on (their centres are at 39.0625%
 * of the dial width; a tick box is 40dp, so the band is its centre radius plus or minus 20dp). Outside the band
 * no tick is "nearest" in any useful sense: at the centre all twelve are equidistant, so a plain nearest search
 * would pick one by floating-point noise (the centre press then changed the value to an arbitrary number).
 *
 * @param {number} width the dial's measured width in px (0 before layout)
 * @param {number} x press x, relative to the dial
 * @param {number} y press y, relative to the dial
 * @returns {number} the tick index, or -1
 */
export function dialTickAt(width, x, y) {
  if (!(width > 0)) return -1;
  const c = width / 2;
  const R = width * 0.390625;
  const r = Math.hypot(x - c, y - c);
  if (Math.abs(r - R) > 20) return -1;
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * Math.PI / 180;
    const d = (c + Math.cos(a) * R - x) ** 2 + (c + Math.sin(a) * R - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}
