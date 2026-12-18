import {expect, userEvent, waitFor} from 'storybook/test';
import {expectFocusRing} from './expectStateLayer';

/** Tabs from the top of the page, as a keyboard user arriving on it would, until `host` has focus. */
export async function tabFromTop(host: HTMLElement) {
  (document.activeElement as HTMLElement | null)?.blur();
  for (let i = 0; i < 40 && document.activeElement !== host; i++) await userEvent.tab();
  await expect(document.activeElement).toBe(host);
}

export type ModalKeyboardOptions = {
  /** The control that opens the overlay; it must be a Tab stop with a visible focus ring. */
  trigger: HTMLElement;
  /** Finds the open overlay surface (role dialog). */
  findSurface: () => Promise<HTMLElement>;
  /** Text inside the overlay that is not focusable: a pointer click there must not drop focus out of the trap. */
  innerText: () => HTMLElement;
  /** How many times the story has called `onDismiss` so far, read from the rendered page. */
  dismissCalls: () => number;
  step: (label: string, play: () => Promise<void>) => Promise<void> | void;
};

/**
 * The keyboard contract of a modal overlay (#227): Tab from the top reaches the trigger with a visible ring; Enter
 * opens the overlay and focus moves into it; Tab and Shift+Tab stay inside while it is modal, also after a pointer
 * click on its non-focusable text; Escape closes it once; focus returns to the trigger.
 */
export async function expectModalKeyboard({trigger, findSurface, innerText, dismissCalls, step}: ModalKeyboardOptions) {
  await step('Tab from the top of the page reaches the trigger with a visible focus ring', async () => {
    await tabFromTop(trigger);
    await waitFor(() => expectFocusRing(trigger));
  });
  let surface!: HTMLElement;
  await step('Enter opens the overlay and focus moves into it', async () => {
    await userEvent.keyboard('{Enter}');
    surface = await findSurface();
    await waitFor(() => expect(surface.contains(document.activeElement)).toBe(true));
  });
  const stayInside = async (keys: string) => {
    for (let i = 0; i < 5; i++) {
      await userEvent.keyboard(keys);
      await expect(surface.contains(document.activeElement), `${keys} #${i + 1} left the overlay for ${document.activeElement?.outerHTML.slice(0, 80)}`).toBe(true);
    }
  };
  await step('Tab and Shift+Tab stay inside while it is modal', async () => {
    await stayInside('{Tab}');
    await stayInside('{Shift>}{Tab}{/Shift}');
  });
  await step('a click on its text keeps Tab and Shift+Tab inside', async () => {
    await userEvent.click(innerText());
    await stayInside('{Tab}');
    await userEvent.click(innerText());
    await stayInside('{Shift>}{Tab}{/Shift}');
  });
  await step('after a click on its text, Escape closes it once and focus returns to the trigger', async () => {
    const before = dismissCalls();
    await userEvent.click(innerText());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(dismissCalls()).toBe(before + 1));
    await waitFor(() => expect(trigger).toHaveFocus());
    await waitFor(() => expect(surface.isConnected).toBe(false));
    await expect(dismissCalls()).toBe(before + 1);
    await expect(trigger).toHaveFocus();
  });
}
