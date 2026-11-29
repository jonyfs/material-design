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
