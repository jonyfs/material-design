import {expect, waitFor} from 'storybook/test';

const lum = (css: string) => {
  const [r, g, b] = (css.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((x) => {
    const c = Number(x) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio of two computed `rgb()` strings. */
export const cssContrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * Asserts the glyph of a navigation item is 24dp (M3 icon size, not the 14px web default) and meets the
 * 3:1 non-text contrast against the filled pill it sits on (the nearest ancestor with a background).
 */
export async function expectIconOnPill(item: HTMLElement) {
  const icon = [...item.querySelectorAll<HTMLElement>('*')].find((n) => n.children.length === 0 && getComputedStyle(n).fontFamily.includes('Symbols'));
  expect(icon).toBeTruthy();
  const glyph = icon!;
  await waitFor(() => expect(glyph.getBoundingClientRect().width).toBeGreaterThanOrEqual(23));
  let bg: HTMLElement | null = glyph;
  while (bg && getComputedStyle(bg).backgroundColor === 'rgba(0, 0, 0, 0)') bg = bg.parentElement;
  expect(cssContrast(getComputedStyle(glyph).color, getComputedStyle(bg!).backgroundColor)).toBeGreaterThanOrEqual(3);
}
