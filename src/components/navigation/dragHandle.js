/** Pure maths for the vertical drag handle (a pane splitter), free of React so it can be unit tested. */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** New size of the pane before the handle after dragging by `dx` (physical pixels, positive to the right). */
export function dragValue(start, dx, rtl, min, max) {
  return clamp(start + (rtl ? -dx : dx), min, max);
}

/** New size for a key press on a focused splitter, or null when the key is not one. */
export function splitterKey(key, value, min, max, step, rtl) {
  const grow = rtl ? 'ArrowLeft' : 'ArrowRight';
  const shrink = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === grow) return clamp(value + step, min, max);
  if (key === shrink) return clamp(value - step, min, max);
  if (key === 'Home') return min;
  if (key === 'End') return max;
  return null;
}
