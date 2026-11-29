/**
 * The horizontal nudge of a pressed item. An animated value that has no `interpolate` (a plain number
 * from a test renderer or a stub) yields 0 instead of throwing.
 *
 * @param {import('react-native').Animated.Value} value
 * @returns {import('react-native').Animated.AnimatedInterpolation<number> | 0}
 */
export function nudgeFor(value) {
  return typeof value.interpolate === 'function'
    ? value.interpolate({inputRange: [-1, 0, 1], outputRange: [-6, 0, 6]})
    : 0;
}
