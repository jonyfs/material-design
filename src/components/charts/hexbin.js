/**
 * Hexagonal binning for HexbinChart. Pure, so it is unit-tested without a renderer.
 *
 * Pointy-top hexagons of circumradius `radius`: a cell is sqrt(3)*radius wide and 2*radius tall, rows are
 * 1.5*radius apart and odd rows shift half a cell right.
 */

/**
 * Bins pixel positions into hexagon cells.
 * @param {{px: number, py: number}[]} points positions in px, inside a `width` x `height` box
 * @param {{radius: number, width: number, height: number}} box
 * @returns {{cx: number, cy: number, n: number}[]} one entry per cell, with its centre and point count
 */
export function hexBins(points, {radius, width, height}) {
  const dx = radius * Math.sqrt(3), dy = radius * 1.5;
  const clamp = (v, hi) => Math.min(Math.max(v, 0), Math.max(0, hi));
  /* The lattice is laid out inside the box: the first row sits one radius down and each row's first cell half a
     cell in, and a point past the last whole cell goes to that cell. Clamping the centre of an outside cell
     instead (the old way) kept its own key and drew it on top of its neighbour. */
  const lastRow = Math.floor((height - 2 * radius) / dy);
  const bins = new Map();
  for (const {px, py} of points) {
    /* The hexagon that contains the point is the nearest centre: round in cube coordinates. Rounding the row and
       then the column on their own (a rectangular nearest) sent a point near a slanted edge to a cell up to 1.5
       cells away. */
    const [q, r] = cubeRound((px - dx / 2) / dx - (py - radius) / (3 * radius), (py - radius) / dy);
    const row = clamp(r, lastRow);
    const x0 = dx / 2 + (row % 2 ? dx / 2 : 0);
    /* A row clamped onto the box shifts by half a cell on alternate rows, so the column is found again in it. */
    const c = row === r ? q + (r - (r & 1)) / 2 : Math.round((px - x0) / dx);
    const col = clamp(c, Math.floor((width - dx / 2 - x0) / dx));
    const key = row + ':' + col;
    const b = bins.get(key);
    if (b) b.n++; else bins.set(key, {cx: x0 + col * dx, cy: radius + row * dy, n: 1});
  }
  return [...bins.values()];
}

/** Nearest whole axial hex (q, r) to fractional axial (q, r), by rounding the cube coordinates (q, r, -q-r). */
function cubeRound(q, r) {
  const s = -q - r;
  let rq = Math.round(q), rr = Math.round(r);
  const rs = Math.round(s);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return [rq, rr];
}

export default {hexBins};
