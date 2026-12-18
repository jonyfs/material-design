import {expect, userEvent, waitFor} from 'storybook/test';
import {expectFocusRing} from './expectStateLayer';

/**
 * Keyboard focus is visible on `host`: the focus ring it draws passes `expectFocusRing` (width, contrast, one
 * indicator), or, for a host that draws none, the browser outline or a box-shadow is showing.
 */
export async function expectVisibleFocus(host: HTMLElement) {
  await expect(document.activeElement).toBe(host);
  const ring = host.querySelector('[data-focus-ring]');
  if (ring) {
    await waitFor(() => expect(ring.getAttribute('data-focus-ring')).not.toBe('pending'));
    await waitFor(() => expectFocusRing(host));
    return;
  }
  await waitFor(() => {
    const s = getComputedStyle(host);
    expect((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none').toBe(true);
  });
}

/**
 * From a fresh page (nothing focused), Tab reaches each of `expected` in this order, each with a visible
 * indicator. Stops in other parts of the page are skipped; a stop inside `root` that is not expected fails.
 */
export async function expectTabOrder(root: HTMLElement, expected: HTMLElement[]) {
  (document.activeElement as HTMLElement | null)?.blur();
  const seen: Element[] = [];
  for (let i = 0; i < 40 && seen.length < expected.length; i++) {
    await userEvent.tab();
    const a = document.activeElement as HTMLElement | null;
    if (!a || !root.contains(a) || seen.includes(a)) continue;
    await expect(a).toBe(expected[seen.length]);
    seen.push(a);
    await expectVisibleFocus(a);
  }
  await expect(seen).toHaveLength(expected.length);
}

/** Activating the focused `host` with Enter leaves keyboard focus on it (it is not lost to the body). */
export async function expectFocusKeptOnEnter(host: HTMLElement) {
  await expect(document.activeElement).toBe(host);
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(document.activeElement).toBe(host));
  await expectVisibleFocus(host);
}
