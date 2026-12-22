/**
 * Holds an overlay half way through its exit so a story can inspect it. Under Vitest react-native-web
 * swaps `Animated` for its mock, where `timing` jumps to the end value (see `motionProbe.ts`), so an
 * exit can never be sampled over time. This wraps `Animated.timing`: a timing that heads to 0 (an exit)
 * is recorded and parks its value at 0.5 without finishing, so the surface stays mounted half way out;
 * every other timing runs as normal. `release()` finishes the held exits.
 */
export function holdExit(animated: any) {
  const original = animated.timing;
  const exits: {duration: number}[] = [];
  const held: {value: any; done: ((r: {finished: boolean}) => void) | undefined}[] = [];
  animated.timing = (value: any, config: any) => {
    if (config.toValue !== 0) return original(value, config);
    exits.push({duration: config.duration});
    return {
      start: (done?: (r: {finished: boolean}) => void) => {
        value.setValue(0.5);
        held.push({value, done});
      },
      stop: () => {},
      reset: () => {},
    };
  };
  return {
    exits,
    release: () => {
      for (const h of held.splice(0)) {
        h.value.setValue(0);
        h.done?.({finished: true});
      }
    },
    restore: () => {
      animated.timing = original;
    },
  };
}
