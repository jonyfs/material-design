import {userEvent} from 'storybook/test';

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
