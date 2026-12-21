import {userEvent} from 'storybook/test';
import {Animated} from '../rn';

/** The computed corner radii of `el`, in px: top left, top right, bottom right, bottom left. */
export function radiiOf(el: Element): number[] {
  const s = getComputedStyle(el);
  return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(parseFloat);
}

/** Runs `check` with the pointer held down on `el`, then releases it. */
export async function whilePressed(el: HTMLElement, check: () => Promise<void>) {
  await userEvent.pointer({keys: '[MouseLeft>]', target: el});
  try {
    await check();
  } finally {
    await userEvent.pointer({keys: '[/MouseLeft]', target: el});
    await userEvent.unhover(el);
    el.blur();
  }
}

/**
 * Under Vitest react-native-web's mock `spring` lands instantly, so a flight cannot be seen. This parks each spring at
 * `fraction` of its way and records its config.
 */
export function holdSprings(fraction: number) {
  const animated = Animated as any;
  const original = animated.spring;
  const springs: any[] = [];
  animated.spring = (value: any, config: any) => ({
    start: () => {
      springs.push(config);
      const from = value.__getValue();
      value.setValue(from + (config.toValue - from) * fraction);
    },
  });
  return {springs, restore: () => { animated.spring = original; }};
}
