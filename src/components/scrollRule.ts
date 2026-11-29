/** Pure overflow rule behind `useScrollableBody`, kept free of React so it can be unit tested. */

/** True when measured content is taller than its measured view by more than 1px of rounding slack. Unmeasured (0 or NaN) never overflows. */
export function contentOverflows(view: number, content: number): boolean {
  if (!(view > 0) || !(content > 0)) return false;
  return content > view + 1;
}
