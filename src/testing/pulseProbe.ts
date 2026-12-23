import {expect, waitFor} from 'storybook/test';

/** The element, or the nearest ancestor below `root`, that the CSS pulse of `SoftPulse` is set on. */
function pulsing(root: Element) {
  return [root, ...Array.from(root.querySelectorAll('*'))].filter((el) => getComputedStyle(el).animationName !== 'none') as HTMLElement[];
}

/** Waits until one element under `root` fades: its opacity changes, stays at `min` or above, and it does not move. */
export async function expectSoftPulse(root: Element, min = 0.5) {
  const [el, ...rest] = pulsing(root);
  await expect(el).toBeTruthy();
  await expect(rest).toHaveLength(0);
  const start = el!.getBoundingClientRect();
  const seen: number[] = [];
  await waitFor(() => { seen.push(Number(getComputedStyle(el!).opacity)); expect(new Set(seen).size).toBeGreaterThan(3); }, {timeout: 5000});
  await expect(Math.min(...seen)).toBeGreaterThanOrEqual(min);
  await expect(getComputedStyle(el!).transform).toBe('none');
  await expect(el!.getBoundingClientRect()).toEqual(start);
}

export async function expectNoPulse(root: Element) {
  await expect(pulsing(root)).toHaveLength(0);
}
