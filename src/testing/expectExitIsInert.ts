import {expect, waitFor, within} from 'storybook/test';
import {Animated} from '../rn';
import {holdExit} from './holdExit';

/**
 * Web: closes a menu with `close()`, holds it half way out and checks nobody can use it: it is hidden from assistive
 * tech, no item is a Tab stop or holds focus, a pointer at an item's place lands elsewhere, and Enter, Space or a
 * click on an item does nothing (`calls` is unchanged). `whileLeaving` adds a story's own checks. Then the exit ends
 * and the menu is out of the tree.
 */
export async function expectExitIsInert(
  canvasElement: HTMLElement,
  {close, calls, whileLeaving}: {close: () => unknown; calls: () => number; whileLeaving?: (menu: HTMLElement) => void | Promise<void>},
) {
  const canvas = within(canvasElement);
  const menu = await canvas.findByRole('menu');
  const items = [...menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
  await expect(items.length).toBeGreaterThan(0);
  const hold = holdExit(Animated);
  try {
    await close();
    await waitFor(() => expect(hold.exits).toHaveLength(1));
    const before = calls();
    await expect(menu.isConnected, 'the menu is still in the tree while it leaves').toBe(true);
    await expect(parseFloat(getComputedStyle(menu).opacity)).toBe(0.5);
    await expect(canvas.queryByRole('menu'), 'announced as open').toBeNull();
    await waitFor(() => expect(menu.contains(document.activeElement), 'focus left the menu').toBe(false));
    for (const item of items) {
      await expect(item.tabIndex).toBe(-1);
      const r = item.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      await expect(menu.contains(hit), 'a pointer reaches the leaving menu').toBe(false);
      item.click();
      for (const key of ['Enter', ' ']) {
        item.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
        item.dispatchEvent(new KeyboardEvent('keyup', {key, bubbles: true, cancelable: true}));
      }
    }
    await expect(calls()).toBe(before);
    await whileLeaving?.(menu);
    hold.release();
    await waitFor(() => expect(menu.isConnected).toBe(false));
  } finally {
    hold.restore();
  }
}
