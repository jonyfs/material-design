/*
 * Keylines of the M3 multi-browse carousel: how wide each item is, and where it sits in the viewport, at every
 * scroll stop. Pure, so node:test covers it; `Carousel` interpolates between the stops as the strip scrolls.
 *
 * A stop shows large items, then a medium one and a small one. At the far end the medium and small slots move to
 * the leading side, so the last items can become large too. Items tile with one gap at every stop, so they also
 * tile at every point between two stops.
 */

const PREFERRED = 240;
const SMALL = 56;
const GAP = 8;

export function keylines(count, width) {
  if (count < 2 || !(width > 0) || count * (PREFERRED + GAP) - GAP <= width) return null;
  const fit = Math.round((width - PREFERRED / 2 - SMALL * 1.5 - 2 * GAP) / (PREFERRED + GAP));
  const shown = Math.max(1, Math.min(fit, count - 1));
  /* With one item beyond the large ones there is room for a medium slot only. */
  const full = count - shown >= 2;
  /* width = shown large + medium [+ small] + gaps, with medium = (large + small) / 2. */
  const large = (width - SMALL * (full ? 1.5 : 0.5) - (shown + (full ? 1 : 0)) * GAP) / (shown + 0.5);
  const medium = (large + SMALL) / 2;
  if (large < SMALL * 2) return null;
  const tail = full ? [medium, SMALL] : [medium];
  const stops = count - shown;
  const states = [];
  for (let first = 0; first <= stops; first++) {
    const after = count - first - shown;
    const end = tail.slice(0, after);
    const lead = [...tail].reverse().slice(0, tail.length - end.length);
    const window = [...lead, ...Array(shown).fill(large), ...end];
    const from = first - lead.length;
    const widths = Array.from({length: count}, (_, i) => window[i - from] ?? SMALL);
    let x = -widths.slice(0, from).reduce((sum, w) => sum + w + GAP, 0);
    states.push(widths.map((w) => {
      const item = {x, width: w};
      x += w + GAP;
      return item;
    }));
  }
  return {large, medium, small: SMALL, gap: GAP, step: large + GAP, shown, states};
}

/** The stop closest to `current` at which item `index` is large. */
export function revealState(k, current, index) {
  return Math.min(Math.max(current, index - k.shown + 1), index, k.states.length - 1);
}
