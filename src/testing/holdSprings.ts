/**
 * Holds every spring that starts at a point of its way, so a story can measure the flight. Under Vitest react-native-web
 * swaps `Animated` for its mock, where `spring` lands at once (see `motionProbe.ts`). `at(0)` puts the values back where
 * they started, `at(0.5)` half way, and `release()` lands them; a spring that starts later is held at the same point.
 */
export function holdSprings(animated: any, point = 0) {
  const original = animated.spring;
  const held = new Map<any, {from: number; to: number}>();
  const targets: number[] = [];
  const place = (value: any) => {
    const {from, to} = held.get(value)!;
    value.setValue(from + (to - from) * point);
  };
  animated.spring = (value: any, config: any) => ({
    start: () => {
      targets.push(config.toValue);
      held.set(value, {from: value.__getValue(), to: config.toValue});
      place(value);
    },
    stop: () => {},
    reset: () => {},
  });
  const at = (next: number) => {
    point = next;
    for (const value of held.keys()) place(value);
  };
  return {
    /** The target of each spring started so far. */
    targets,
    at,
    release: () => { at(1); held.clear(); },
    restore: () => { animated.spring = original; },
  };
}
