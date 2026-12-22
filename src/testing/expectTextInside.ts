import {expect, waitFor} from 'storybook/test';

/** Web: in each host (a row, a segment) every text and icon lies inside its box, so a long label wraps instead of being clipped or pushed out. */
export async function expectTextInside(root: HTMLElement, hosts: string) {
  await waitFor(() => expect(root.querySelectorAll(hosts).length).toBeGreaterThan(0));
  for (const host of root.querySelectorAll<HTMLElement>(hosts)) {
    const box = host.getBoundingClientRect();
    for (const n of host.querySelectorAll<HTMLElement>('*')) {
      if (n.children.length || !n.textContent) continue;
      const r = n.getBoundingClientRect();
      const what = `"${n.textContent}" in "${host.textContent}"`;
      await expect(r.left, `${what}: left`).toBeGreaterThanOrEqual(box.left - 0.5);
      await expect(r.right, `${what}: right`).toBeLessThanOrEqual(box.right + 0.5);
      await expect(r.top, `${what}: top`).toBeGreaterThanOrEqual(box.top - 0.5);
      await expect(r.bottom, `${what}: bottom`).toBeLessThanOrEqual(box.bottom + 0.5);
      await expect(n.scrollWidth, `${what}: cut`).toBeLessThanOrEqual(n.clientWidth + 1);
    }
  }
}
