import {expect, waitFor} from 'storybook/test';

/** Asserts every icon glyph inside `root` renders `size` px square (web). Navigation items want 24dp, not the 14px untinted default. */
export async function expectIconSize(root: HTMLElement, size = 24) {
  const glyphs = [...root.querySelectorAll<HTMLElement>('*')].filter((n) => n.children.length === 0 && getComputedStyle(n).fontFamily.includes('Symbols'));
  expect(glyphs.length).toBeGreaterThan(0);
  for (const g of glyphs) {
    await waitFor(() => {
      const r = g.getBoundingClientRect();
      expect(Math.round(r.width)).toBe(size);
      expect(Math.round(r.height)).toBe(size);
    });
  }
}
