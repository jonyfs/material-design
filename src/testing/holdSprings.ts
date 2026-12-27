import {onCutShort} from './onCutShort';

/**
 * Holds every spring that starts at a point of its way, so a story can measure the flight. Under Vitest react-native-web
 * swaps `Animated` for its mock, where `spring` lands at once (see `motionProbe.ts`). `at(0)` puts the values back where
 * they started, `at(0.5)` half way, and `release()` lands them and reports their end; a spring that starts later is held at the same point.
 * A held spring that is stopped, replaced by another, or whose view unmounts, ends cut short (`finished: false`).
 * `holdSprings(Animated, 1)` lets every spring land and only records it. Call `restore()` when done.
 */
export function holdSprings(animated: any, point = 0) {
  const original = animated.spring;
  const held = new Map<any, {from: number; to: number; done?: ((r: {finished: boolean}) => void) | undefined; undo: () => void}>();
  const targets: number[] = [];
  const configs: Record<string, any>[] = [];
  const place = (value: any) => {
    const {from, to} = held.get(value)!;
    value.setValue(from + (to - from) * point);
  };
  animated.spring = (value: any, config: any) => ({
    start: (done?: (r: {finished: boolean}) => void) => {
      targets.push(config.toValue);
      configs.push(config);
      /* A spring that takes over a value stops the one before it, which reports that it did not finish. */
      const replaced = held.get(value);
      if (replaced) {
        held.delete(value);
        replaced.undo();
        replaced.done?.({finished: false});
      }
      const undo = onCutShort(value, () => {
        held.delete(value);
        done?.({finished: false});
      });
      held.set(value, {from: value.__getValue(), to: config.toValue, done, undo});
      place(value);
      if (point !== 1) return;
      undo();
      held.get(value)!.done = undefined; // landed: it has reported its end, but `at()` still moves it
      done?.({finished: true});
    },
    stop: () => {},
    reset: () => {},
  });
  const at = (next: number) => {
    point = next;
    for (const value of held.keys()) place(value);
  };
  return {
    /** The target of each spring started so far, and its whole config. */
    targets,
    configs,
    at,
    release: () => {
      at(1);
      const landed = [...held.values()];
      held.clear();
      for (const {done, undo} of landed) {
        undo();
        done?.({finished: true});
      }
    },
    restore: () => { animated.spring = original; },
  };
}
