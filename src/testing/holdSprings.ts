import {Animated} from '../rn';

/**
 * Holds every `Animated.spring` a story starts at `share` of its way (0: still where it was). Under Vitest
 * react-native-web's mock spring lands at once, so a flight cannot be sampled. `springs` records each one and
 * `release()` lands them. Pair with `restore()`, or return it from `beforeEach`.
 */
export function holdSprings(share = 0) {
  const animated = Animated as any;
  const original = animated.spring;
  const springs: {value: any; config: any}[] = [];
  animated.spring = (value: any, config: any) => ({
    start: () => {
      springs.push({value, config});
      const from = value.__getValue();
      value.setValue(from + (config.toValue - from) * share);
    },
    stop: () => {},
    reset: () => {},
  });
  return {
    springs,
    release: () => { for (const s of springs) s.value.setValue(s.config.toValue); },
    restore: () => { animated.spring = original; },
  };
}
