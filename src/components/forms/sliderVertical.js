/** Pure maths for the vertical slider, free of React so it can be unit tested. */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Position of `value` along the range, 0 to 1. */
export function fractionOf(value, min, max) {
  if (!(max > min)) return 0;
  return clamp((value - min) / (max - min), 0, 1);
}

/**
 * Value for a touch at `y` measured from the TOP of a track `height` tall. The bottom is the minimum.
 * Vertical position never depends on the reading direction, so there is no RTL branch.
 */
export function valueFromY(y, height, min, max, step) {
  if (!(height > 0)) return min;
  let v = min + (1 - clamp(y / height, 0, 1)) * (max - min);
  if (step) v = min + Math.round((v - min) / step) * step;
  return clamp(v, min, max);
}

/** Next value for a key, or null when the key is not a slider key. */
export function keyToValue(key, value, min, max, step) {
  const unit = step || (max - min) / 100;
  switch (key) {
    case 'ArrowUp':
    case 'ArrowRight':
      return clamp(value + unit, min, max);
    case 'ArrowDown':
    case 'ArrowLeft':
      return clamp(value - unit, min, max);
    case 'PageUp':
      return clamp(value + unit * 10, min, max);
    case 'PageDown':
      return clamp(value - unit * 10, min, max);
    case 'Home':
      return min;
    case 'End':
      return max;
    default:
      return null;
  }
}
