import {expect, userEvent, waitFor} from 'storybook/test';
import {compositeOver, contrastRatio} from '../components/stateLayer-core.js';

const outlineShows = (el: Element) => {
  const s = getComputedStyle(el);
  return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
};

/** The ring of the surface itself, not one that a control inside it draws. */
export const surfaceRing = (surface: Element) => surface.querySelector(':scope > [data-surface-ring] [data-focus-ring]');

/**
 * #338: a modal surface that holds focus itself, after keyboard input, draws one themed ring inside its edge, at 3:1 or
 * better on its own fill, and the browser outline is off. After pointer input there is no ring.
 */
export async function expectSurfaceFocusRing(surface: HTMLElement) {
  await waitFor(() => expect(surface).toHaveFocus());
  await waitFor(() => expect(surfaceRing(surface)).not.toBeNull());
  const ring = surfaceRing(surface)!;
  const css = getComputedStyle(ring);
  expect(parseFloat(css.borderTopWidth)).toBeGreaterThanOrEqual(2);
  const fill = compositeOver(getComputedStyle(surface).backgroundColor, [255, 255, 255, 1]);
  expect(contrastRatio(css.borderTopColor, fill)).toBeGreaterThanOrEqual(3);
  expect(outlineShows(surface)).toBe(false);
  const s = surface.getBoundingClientRect();
  const r = ring.getBoundingClientRect();
  for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(Math.abs(r[side] - s[side])).toBeLessThanOrEqual(1);
  /* A sheet against the window edge has square corners there, and so has its ring. */
  for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'] as const) {
    expect(css[corner], corner).toBe(getComputedStyle(surface)[corner]);
  }
  /* A press on the surface keeps focus there, but the last input is a pointer now. */
  await userEvent.click(surface);
  await expect(surface).toHaveFocus();
  await waitFor(() => expect(surfaceRing(surface)).toBeNull());
  await userEvent.keyboard('{Shift}');
  await waitFor(() => expect(surfaceRing(surface)).not.toBeNull());
}
