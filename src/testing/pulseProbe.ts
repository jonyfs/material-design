import {expect, waitFor} from 'storybook/test';

/** The element, or the descendants of `root`, that the CSS pulse of `SoftPulse` is set on. */
function pulsing(root: Element) {
  return [root, ...Array.from(root.querySelectorAll('*'))].filter((el) => getComputedStyle(el).animationName !== 'none') as HTMLElement[];
}

/** Waits until one element under `root` fades: its opacity changes, stays at `min` or above, and it does not move. */
export async function expectSoftPulse(root: Element, min = 0.5) {
  const [el, ...rest] = pulsing(root);
  await expect(el).toBeTruthy();
  await expect(rest).toHaveLength(0);
  /* Numbers, not the DOMRect: it has no own properties, so comparing two of them compares nothing. */
  const box = () => { const r = el!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
  const start = box();
  const seen: number[] = [];
  await waitFor(() => { seen.push(Number(getComputedStyle(el!).opacity)); expect(box()).toEqual(start); expect(new Set(seen).size).toBeGreaterThan(3); }, {timeout: 5000});
  await expect(Math.min(...seen)).toBeGreaterThanOrEqual(min);
  await expect(getComputedStyle(el!).transform).toBe('none');
  await expect(box()).toEqual(start);
}

export async function expectNoPulse(root: Element) {
  await expect(pulsing(root)).toHaveLength(0);
}
