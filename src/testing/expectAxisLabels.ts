import {expect, waitFor} from 'storybook/test';

/** Leaf elements whose text is a tick value: "12", "-3.5", "1.2k", "40%". */
export function tickLabels(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('div, span')].filter(el =>
    el.children.length === 0 && /^-?\d+(\.\d+)?[kMB]?%?$/.test(el.textContent?.trim() ?? ''));
}

/**
 * The chart prints at least `min` numeric tick labels in its gutters (an empty gutter asks the reader to guess
 * the scale), and none of them is cut by its box.
 */
export async function expectAxisLabels(root: HTMLElement, min = 3) {
  await waitFor(() => expect(tickLabels(root).length).toBeGreaterThanOrEqual(min));
  for (const el of tickLabels(root)) await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 0.5);
}
