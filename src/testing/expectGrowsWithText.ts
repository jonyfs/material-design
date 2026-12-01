import {expect} from 'storybook/test';

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/**
 * Asserts a control with a fixed-looking size (chip 32, search bar 56, code cell 56) grows with its text.
 * 1. `min-height` equals the nominal size (`height` would compute to the same pixels at 1x, `min-height` would read 0px).
 * 2. The toolbar text scale is a CSS zoom, so box and text scale together and "text inside box" would always hold. To
 *    prove growth for real, the text is inflated to 3x its own font size and line height (not a zoom), and the box must
 *    get taller than before and still contain it. A box with a fixed `height` fails here: the text overflows it.
 * The inline style is restored afterwards.
 */
export async function expectGrowsWithText(box: HTMLElement, text: HTMLElement, minHeight: number) {
  await expect(getComputedStyle(box).minHeight).toBe(`${minHeight}px`);
  const before = box.getBoundingClientRect().height;
  const cs = getComputedStyle(text);
  const fontSize = parseFloat(cs.fontSize);
  const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.5;
  const saved = {fontSize: text.style.fontSize, lineHeight: text.style.lineHeight};
  text.style.fontSize = `${fontSize * 3}px`;
  text.style.lineHeight = `${lineHeight * 3}px`;
  try {
    await frame();
    const b = box.getBoundingClientRect();
    const t = text.getBoundingClientRect();
    await expect(b.height).toBeGreaterThan(before + 0.5);
    await expect(t.top).toBeGreaterThanOrEqual(b.top - 0.5);
    await expect(t.bottom).toBeLessThanOrEqual(b.bottom + 0.5);
  } finally {
    text.style.fontSize = saved.fontSize;
    text.style.lineHeight = saved.lineHeight;
  }
}
