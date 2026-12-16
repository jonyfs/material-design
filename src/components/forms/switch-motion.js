/**
 * Motion decisions of the Switch, kept free of React so a node test can check them. `Animated` is
 * passed in because react-native-web swaps it for an instant mock under vitest, which would make a
 * "reduced motion bypasses the spring" assertion pass whether or not the code is right.
 */

const REST = {off: 16, on: 24};
/** M3: the thumb is 28dp while pressed, whatever its resting size. */
export const PRESSED_SIZE = 28;
/** Thumb box (28dp), centre at off (14) and the travel to on (18): the Switch and the tests both read these. */
export const THUMB = {box: 28, offCentre: 14, travel: 18};

/** Thumb diameter for progress `p` (0 off, 1 on) and press `q` (0 up, 1 down). */
export function thumbSizeAt(p, q) {
  const rest = REST.off + (REST.on - REST.off) * p;
  return rest + (PRESSED_SIZE - rest) * q;
}

/**
 * Move `value` to `toValue`: straight there under reduced motion, otherwise on `spring`. Re-targets
 * from the current value and velocity when called mid-flight.
 *
 * @returns {'instant' | 'spring'}
 */
export function driveProgress(Animated, value, toValue, reduced, spring) {
  if (reduced) {
    value.stopAnimation();
    value.setValue(toValue);
    return 'instant';
  }
  Animated.spring(value, {toValue, ...spring, useNativeDriver: false}).start();
  return 'spring';
}

/**
 * The thumb is a fixed 28dp box at the track's start edge, moved with `translateX` and resized with
 * `scale` (both transform, not layout). Returns the translation and scale for progress `p` and press `q`.
 * Centre runs 14 (off) to 32 (on), so the box moves 18dp; the scale is the thumb size over 28.
 */
export function thumbGeometry(p, q) {
  return {x: THUMB.travel * p, scale: thumbSizeAt(p, q) / PRESSED_SIZE};
}
