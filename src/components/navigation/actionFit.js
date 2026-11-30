/**
 * What to render for a measured width: how many actions, and whether the overflow button takes a slot.
 * Before the first layout (`measured: false`) nothing renders, so no action flashes into overflow. A width
 * narrower than one slot renders nothing at all, because even the overflow button would not fit.
 */
export function layoutFor(width, count, size = 48, gap = 0) {
  if (!(width > 0)) return {measured: false, shown: 0, overflow: false};
  if (!(count > 0) || width < size) return {measured: true, shown: 0, overflow: false};
  const shown = visibleCount(width, count, size, gap);
  return {measured: true, shown, overflow: shown < count};
}

/** How many action buttons fit in a row before the rest move into an overflow menu. Pure, so it is unit tested. */
export function visibleCount(width, count, size = 48, gap = 0) {
  if (!(count > 0) || !(width > 0)) return 0;
  const need = (n) => n * size + Math.max(0, n - 1) * gap;
  if (need(count) <= width) return count;
  /* Not everything fits: one slot goes to the overflow button. */
  let n = count - 1;
  while (n > 0 && need(n + 1) > width) n--;
  return n;
}
