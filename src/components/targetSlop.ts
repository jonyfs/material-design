/**
 * Touch-target maths shared by every pressable that is drawn smaller than the M3 minimum.
 * The visual size stays; only the pressable area grows, and only on the vertical axis, because
 * controls sit side by side in rows and horizontal slop would steal a neighbour's presses.
 */
export const MIN_TARGET = 48;

export type Slop = {top: number; bottom: number; left: number; right: number};

/** Vertical slop that lifts a `height` dp control to at least `min` dp, or `undefined` when it is already there.
 * `maxEach` caps each side, so controls that sit close together never reach into each other's target. */
export function slopFor(height: number, min: number = MIN_TARGET, maxEach: number = Infinity): Slop | undefined {
  if (!(height < min)) return undefined;
  const each = Math.min(Math.ceil((min - height) / 2), maxEach);
  return {top: each, bottom: each, left: 0, right: 0};
}

/** The height of the effective target: the visual height plus the slop above and below it. */
export function targetHeight(height: number, slop: Slop | undefined): number {
  return height + (slop ? slop.top + slop.bottom : 0);
}
