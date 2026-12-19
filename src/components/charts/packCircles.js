/**
 * Circle pack layout: one circle per node, area proportional to value, placed largest-first on a spiral
 * from the centre of a `size` box. Pure, so the chart memoises it and it is unit-tested without a renderer.
 *
 * Total circle area fills ~62% of the box; the rest is the packing slack circles inevitably leave. A node the
 * spiral cannot fit was dropped without a trace (two equal nodes drew one circle), so the circles shrink until
 * every node is placed. Areas stay proportional: one scale for all of them.
 *
 * @param {{value: number}[]} nodes
 * @param {number} size
 * @returns {{x: number, y: number, r: number, i: number}[]} `i` is the index in the value-sorted order
 */
export function packCircles(nodes, size) {
  const sorted = [...nodes].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((s, n) => s + Math.max(0, n.value), 0) || 1;
  const cx = size / 2, cy = size / 2;
  const layout = (fill) => {
    const areaBudget = Math.PI * (size / 2) ** 2 * fill;
    const rOf = (v) => Math.sqrt((Math.max(0, v) / total) * areaBudget / Math.PI);
    /** @type {{x: number, y: number, r: number, i: number}[]} */
    const out = [];
    sorted.forEach((n, i) => {
      const r = rOf(n.value);
      if (!i) { out.push({x: cx, y: cy, r, i}); return; }
      // Spiral outward until nothing overlaps — deterministic, unlike a random-restart packer.
      for (let t = 0; t < 4000; t++) {
        const a = t * 0.5, rad = 2 + t * 0.32;
        const x = cx + rad * Math.cos(a), y = cy + rad * Math.sin(a);
        if (x - r < 0 || x + r > size || y - r < 0 || y + r > size) continue;
        if (out.every(p => (p.x - x) ** 2 + (p.y - y) ** 2 >= (p.r + r + 1.5) ** 2)) {
          out.push({x, y, r, i});
          return;
        }
      }
    });
    return out;
  };
  let placed = layout(0.62);
  for (let fill = 0.62 * 0.85; placed.length < sorted.length && fill > 0.05; fill *= 0.85) placed = layout(fill);
  return placed;
}

export default {packCircles};
