import {expect, waitFor} from 'storybook/test';

const MESSAGE = 'No data to show';

/**
 * A chart whose empty state is the root: exactly one `img` on screen, named by the title (when there is one)
 * then the message, with no `img` inside it.
 */
export async function expectEmptyRoot(root: HTMLElement, title?: string, message = MESSAGE) {
  const imgs = root.querySelectorAll('[role="img"]');
  await expect(imgs).toHaveLength(1);
  await expect(imgs[0]!.getAttribute('aria-label')).toBe(title ? `${title}. ${message}` : message);
  await expect(imgs[0]!.querySelector('[role="img"]')).toBeNull();
}

/**
 * A chart that keeps its own `img` wrapper and shows the empty state inside it: still one `img`, none inside
 * another, and the message is plain text a reader can still reach.
 */
export async function expectEmptyNested(root: HTMLElement, message = MESSAGE) {
  await waitFor(() => expect(root.textContent).toContain(message)); // the wrapper draws once it has a width
  await expect(root.querySelectorAll('[role="img"]')).toHaveLength(1);
  await expect(root.querySelector('[role="img"] [role="img"]')).toBeNull();
  // The children of an image are not read, so its name has to say there is no data.
  await expect(root.querySelector('[role="img"]')!.getAttribute('aria-label')).toContain(message);
}
