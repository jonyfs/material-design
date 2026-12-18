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

type Gesture = {dx: number; dy?: number};
export interface SwipeResponderOptions {
  open: boolean;
  reveal: number;
  rtl: boolean;
  setValue: (x: number) => void;
  snap: (to: number) => void;
}

/**
 * The PanResponder config for a row. A claimed horizontal swipe is kept (a parent ScrollView asking for it
 * mid-swipe is refused), and if the system takes it anyway the row settles by the same threshold as a release,
 * so it is never left at a partial offset with `open` out of sync.
 */
export function swipeResponder({open, reveal, rtl, setValue, snap}: SwipeResponderOptions) {
  const settle = (_: unknown, g: Gesture) => snap(swipeSettle(g.dx, open, reveal, rtl));
  return {
    onMoveShouldSetPanResponder: (_: unknown, g: Gesture) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy ?? 0),
    onPanResponderMove: (_: unknown, g: Gesture) => setValue(swipeOffset(g.dx, open, reveal, rtl)),
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: settle,
    onPanResponderTerminate: settle,
  };
}
