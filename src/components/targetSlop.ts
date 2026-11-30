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

/** The M3 minimum scaled by the user's text size: `48 × clamp(fontScale, 1, 2)`. The label grows with the
 * setting, so the target a person must hit grows with it, without the layout box moving. */
export function minTargetFor(fontScale: number = 1): number {
  const s = Number.isFinite(fontScale) ? fontScale : 1;
  return MIN_TARGET * Math.min(2, Math.max(1, s));
}

/** Slop on both axes for a control `width` x `height` dp, each side capped by `maxEach`. Use it for square or
 * narrow controls (checkbox, thumb, icon) where the horizontal reach matters too. The caps are how a dense
 * row keeps neighbours from overlapping: each side may only claim the space its gap can give. */
export function slopBox(
  width: number,
  height: number,
  min: number = MIN_TARGET,
  maxEach: {x?: number; y?: number} = {},
): Slop | undefined {
  const side = (size: number, cap: number) => (size < min ? Math.min(Math.ceil((min - size) / 2), cap) : 0);
  const x = side(width, maxEach.x ?? Infinity);
  const y = side(height, maxEach.y ?? Infinity);
  return x || y ? {top: y, bottom: y, left: x, right: x} : undefined;
}

/** The effective width of a target: the visual width plus the slop to the left and right. */
export function targetWidth(width: number, slop: Slop | undefined): number {
  return width + (slop ? slop.left + slop.right : 0);
}

/** The minimum target for a control: an explicit `override` wins, then the `ctx` text scale (a story or test),
 * then the system `sys` text scale. Scales are clamped to 1..2 by `minTargetFor`. */
export function resolveMinTarget(override: number | undefined, ctx: number | undefined, sys: number | undefined): number {
  return override ?? minTargetFor(ctx ?? sys);
}

/** The absolute-position offsets of the invisible web target. A child is placed from the padding edge, inside
 * the border, so each side also reaches past `border` to measure from the outer edge. */
export function touchTargetInset(slop: Slop, border: number = 0): Slop {
  return {top: 0 - slop.top - border, bottom: 0 - slop.bottom - border, left: 0 - slop.left - border, right: 0 - slop.right - border};
}

/** A per-side cap chosen for the 48dp minimum, grown in step with `min` for a control `size` dp on that axis.
 * The cap is a share of the gap to 48; at 96 the gap is larger, so the cap grows by the same ratio and a
 * dense row still never overlaps more than it did at 48. Unchanged at 48 or when `size` is already there. */
export function scaleCap(cap: number, size: number, min: number): number {
  return size < MIN_TARGET ? (cap * (min - size)) / (MIN_TARGET - size) : cap;
}

/* ---- Input chip ---- */
export const CHIP_LABEL_H = 20;
export const CLOSE_GLYPH = 18;
/** The flex gap between the label and the close button inside an input chip. */
const GAP = 8;
/** What the close button may reach past its glyph on each side to hit 48dp wide: (48 - 18) / 2. */
const CLOSE_SIDE = 15;
/** The most the close target may reach right: the chip's 12dp padding plus part of the 8dp gap between chips. */
const CLOSE_RIGHT_MAX = 20;

/**
 * The slop of the two pressables inside an input chip, for a label `labelW` dp wide at minimum target `min`.
 * Used for `hitSlop` on a device and for `TouchTarget` on the web, so both agree.
 *
 * - label: reaches the minimum tall (scaled with text size). A short label is widened to the left; it never reaches
 *   right because the close target starts there.
 * - close: 48dp wide. It claims the 8dp gap to the label plus whatever it can take of the label without reaching
 *   its centre; a very short label hands the missing width to the right, where the chip padding absorbs it.
 */
export function chipSlops(labelW: number, touchSlop: number, min: number): {label: Slop | undefined; close: Slop | undefined} {
  const labelBox = slopBox(labelW, CHIP_LABEL_H, min, {x: GAP, y: scaleCap(6 + touchSlop, CHIP_LABEL_H, min)});
  const label = labelBox && {...labelBox, right: 0};
  const box = slopBox(CLOSE_GLYPH, CLOSE_GLYPH, min, {x: CLOSE_SIDE, y: scaleCap(7 + touchSlop, CLOSE_GLYPH, min)});
  if (!box) return {label, close: undefined};
  const left = Math.min(box.left, GAP + Math.max(0, Math.ceil(labelW / 2) - 1));
  const right = Math.min(box.right + (box.left - left), CLOSE_RIGHT_MAX);
  return {label, close: {...box, left, right}};
}

/** Caps each side of `slop` on its own. Use it where one side has a close neighbour and the others are free. */
export function capSlop(slop: Slop | undefined, caps: Partial<Slop>): Slop | undefined {
  if (!slop) return undefined;
  const c = (k: keyof Slop) => Math.min(slop[k], caps[k] ?? Infinity);
  return {top: c('top'), bottom: c('bottom'), left: c('left'), right: c('right')};
}

/** The slop of a colour swatch: its ring is `size + 8` dp and the gap to the next swatch 6dp, so each side may
 * claim 3dp whatever the text size. Shared by the device `hitSlop` and the web `TouchTarget`. */
export function swatchSlop(size: number, min: number = MIN_TARGET): Slop | undefined {
  return slopBox(size + 8, size + 8, min, {x: 3, y: 3});
}
