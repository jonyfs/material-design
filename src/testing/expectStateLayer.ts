import {expect, userEvent, waitFor} from 'storybook/test';
import {state} from '../theme/tokens.js';

/* The layer is the only descendant that is click-through (`pointer-events: none`), tinted and visible. */
function layerOpacity(host: Element): number {
  const hits = [...host.querySelectorAll('*')].filter((n) => {
    const s = getComputedStyle(n);
    return s.pointerEvents === 'none' && s.position === 'absolute' && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && Number(s.opacity) > 0;
  });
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
  await userEvent.pointer({keys: '[MouseLeft>]', target: host});
  await waitFor(() => near(layerOpacity(host), state.pressed));
  await userEvent.pointer({keys: '[/MouseLeft]'});
  await userEvent.unhover(host);
}
