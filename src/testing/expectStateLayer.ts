import {expect, userEvent, waitFor} from 'storybook/test';
import {state} from '../theme/tokens.js';

/* The layer is the only descendant that is click-through (`pointer-events: none`), tinted and visible. */
export function findStateLayers(host: Element): Element[] {
  return [...host.querySelectorAll('*')].filter((n) => {
    const s = getComputedStyle(n);
    return s.pointerEvents === 'none' && s.position === 'absolute' && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && Number(s.opacity) > 0;
  });
}

function layerOpacity(host: Element): number {
  const hits = findStateLayers(host);
  return hits.length ? Math.max(...hits.map((n) => Number(getComputedStyle(n).opacity))) : 0;
}

/**
 * Asserts the M3 state layer of a control on the web: none at rest, `state.hover` while hovered,
 * `state.focus` while focused and `state.pressed` while pressed. Expected values come from the
 * tokens, so the assertion moves with them.
 */
export async function expectStateLayers(host: HTMLElement) {
  const near = (got: number, want: number) => expect(got).toBeCloseTo(want, 2);
  await waitFor(() => near(layerOpacity(host), 0));
  await userEvent.hover(host);
  await waitFor(() => near(layerOpacity(host), state.hover));
  await userEvent.unhover(host);
  await waitFor(() => near(layerOpacity(host), 0));
  host.focus();
  await waitFor(() => near(layerOpacity(host), state.focus));
  host.blur();
  await waitFor(() => near(layerOpacity(host), 0));
  /* Pressing normally focuses the host, and `state.pressed` equals `state.focus` (0.10), so reading the layer
     then would pass with a broken press layer. Cancel the default of mousedown so the host is never focused
     while the button is down: the pointer is still over it, so a missing press layer would fall back to the
     hover value (0.08) and fail. */
  const keepBlurred = (e: Event) => e.preventDefault();
  host.addEventListener('mousedown', keepBlurred);
  try {
    await userEvent.pointer({keys: '[MouseLeft>]', target: host});
    await expect(document.activeElement).not.toBe(host);
    await waitFor(() => near(layerOpacity(host), state.pressed));
  } finally {
    host.removeEventListener('mousedown', keepBlurred);
  }
  await userEvent.pointer({keys: '[/MouseLeft]'});
  await userEvent.unhover(host);
}
