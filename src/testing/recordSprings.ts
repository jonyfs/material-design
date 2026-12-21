import {Animated} from '../rn';

/**
 * Records the config of every `Animated.spring` that starts. Under Vitest react-native-web's mock `spring` lands
 * at once, so the start of a motion cannot be seen: by default this parks the value where it is instead.
 * `land: true` lets the original run, for a story that also asserts where the motion ends. Call `restore()` when done.
 */
export function recordSprings({land = false}: {land?: boolean} = {}) {
  const animated = Animated as any;
  const original = animated.spring;
  const configs: Record<string, any>[] = [];
  animated.spring = (value: unknown, config: Record<string, any>) => ({
    start: (done?: (r: {finished: boolean}) => void) => {
      configs.push(config);
      if (land) original(value, config).start(done);
    },
  });
  return {configs, restore: () => { animated.spring = original; }};
}
