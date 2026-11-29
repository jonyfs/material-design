/** Pure swipe math for SwipeableRow, free of React. The row slides toward the start edge to reveal actions
 *  that sit at the end edge: left in LTR (negative translateX), right in RTL (positive). */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** translateX for a drag of `dx` px. `open` means the actions are already revealed when the drag starts. */
export function swipeOffset(dx: number, open: boolean, reveal: number, rtl: boolean): number {
  const d = rtl ? -dx : dx;
  const p = clamp(d + (open ? -reveal : 0), -reveal, 0);
  return rtl ? 0 - p : p;
}

/** translateX the row settles at on release: fully revealed past half the reveal width, else closed. */
export function swipeSettle(dx: number, open: boolean, reveal: number, rtl: boolean): number {
  const p = Math.abs(swipeOffset(dx, open, reveal, rtl));
  return p > reveal / 2 ? (rtl ? reveal : -reveal) : 0;
}
