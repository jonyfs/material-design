import {expect, userEvent, waitFor} from 'storybook/test';
import {state} from '../theme/tokens.js';
import {findStateLayers} from './expectStateLayer';

/**
 * M3 keeps an elevated control at its resting elevation while pressed: the state layer carries the press, the
 * surface does not jump (elevated Button and Card level 1, FAB level 3). Holds the pointer down without focusing
 * the host, waits until the press layer shows at `state.pressed` (so the press really registered), then compares
 * the host's shadow with the one at rest.
 */
export async function expectPressKeepsElevation(host: HTMLElement) {
  const rest = getComputedStyle(host).boxShadow;
  await expect(rest).not.toBe('none');
  const keepBlurred = (e: Event) => e.preventDefault();
  host.addEventListener('mousedown', keepBlurred);
  try {
    await userEvent.pointer({keys: '[MouseLeft>]', target: host});
    await waitFor(() => {
      const opacity = Math.max(0, ...findStateLayers(host).map((n) => Number(getComputedStyle(n).opacity)));
      expect(opacity).toBeCloseTo(state.pressed, 2);
    });
    await expect(getComputedStyle(host).boxShadow).toBe(rest);
  } finally {
    host.removeEventListener('mousedown', keepBlurred);
    await userEvent.pointer({keys: '[/MouseLeft]'});
    await userEvent.unhover(host);
    host.blur();
  }
}
