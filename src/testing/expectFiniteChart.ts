import {expect, waitFor} from 'storybook/test';

const GEOMETRY = ['d', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'transform'];

/**
 * A chart drew with finite numbers only: no SVG geometry attribute and no accessible name holds "NaN",
 * "Infinity" or "undefined". A missing value must become a gap, never a broken coordinate the renderer drops.
 */
export async function expectFiniteChart(root: HTMLElement) {
  await waitFor(() => expect(root.querySelector('svg')).not.toBeNull()); // charts draw once they have a width
  const bad: string[] = [];
  for (const el of root.querySelectorAll('svg *')) {
    for (const a of GEOMETRY) {
      const v = el.getAttribute(a);
      if (v != null && /NaN|Infinity|undefined/.test(v)) bad.push(`<${el.tagName} ${a}="${v.slice(0, 60)}">`);
    }
  }
  for (const el of root.querySelectorAll('[aria-label]')) {
    const v = el.getAttribute('aria-label') ?? '';
    if (/NaN|Infinity|undefined|null/.test(v)) bad.push(`aria-label="${v.slice(0, 80)}"`);
  }
  await expect(bad).toEqual([]);
}
