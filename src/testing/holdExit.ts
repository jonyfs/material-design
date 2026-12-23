import {onCutShort} from './onCutShort';

/**
 * Holds an overlay half way through its exit so a story can inspect it. Under Vitest react-native-web
 * swaps `Animated` for its mock, where `timing` jumps to the end value (see `motionProbe.ts`), so an
 * exit can never be sampled over time. This wraps `Animated.timing`: a timing that heads to 0 (an exit)
 * is recorded and parks its value at 0.5 without finishing, so the surface stays mounted half way out;
 * every other timing runs as normal. `release()` finishes the held exits. One that is stopped, or whose
 * view unmounts, ends cut short instead. `holdExit(Animated, 1)` holds the enters, not the exits.
 */
export function holdExit(animated: any, toward: 0 | 1 = 0) {
  const original = animated.timing;
  const exits: {duration: number}[] = [];
  const held: {value: any; done: ((r: {finished: boolean}) => void) | undefined; undo: () => void}[] = [];
  animated.timing = (value: any, config: any) => {
    if (config.toValue !== toward) return original(value, config);
    exits.push({duration: config.duration});
    return {
      start: (done?: (r: {finished: boolean}) => void) => {
        value.setValue(0.5);
        const entry = {value, done, undo: onCutShort(value, () => {
          held.splice(held.indexOf(entry), 1);
          done?.({finished: false});
        })};
        held.push(entry);
      },
      stop: () => {},
      reset: () => {},
    };
  };
  return {
    exits,
    release: () => {
      for (const h of held.splice(0)) {
        h.undo();
        h.value.setValue(toward);
        h.done?.({finished: true});
      }
    },
    restore: () => {
      animated.timing = original;
    },
  };
}
