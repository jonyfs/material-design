import {expect} from 'storybook/test';

/**
 * Asserts a control with a fixed-looking size (chip 32, search bar 56, code cell 56) sizes itself with
 * `min-height`, so larger text grows the box instead of clipping, and that the text still sits inside it.
 * `height` would compute to the same pixels at 1x, `min-height` would read 0px, which is what this catches.
 */
export async function expectGrowsWithText(box: HTMLElement, text: HTMLElement, minHeight: number) {
  await expect(getComputedStyle(box).minHeight).toBe(`${minHeight}px`);
  const b = box.getBoundingClientRect();
  const t = text.getBoundingClientRect();
  await expect(t.top).toBeGreaterThanOrEqual(b.top - 0.5);
  await expect(t.bottom).toBeLessThanOrEqual(b.bottom + 0.5);
}
