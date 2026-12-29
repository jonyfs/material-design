import {expect, waitFor, within} from 'storybook/test';

/** The first tile of a keyline carousel: its media fills the tile, and the price shows in full. */
export async function expectCarouselTile(canvasElement: HTMLElement, label: string, price: RegExp) {
  const list = await within(canvasElement).findByRole('list', {name: label});
  const tile = list.querySelector<HTMLElement>('[role="listitem"] [role="button"]')!;
  await waitFor(() => expect(list.querySelectorAll('[role="listitem"]')[2]!.getBoundingClientRect().width).toBe(56));
  const text = within(tile).getByText(price);
  await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
  const media = tile.querySelector('svg')!.parentElement!;
  await expect(media.getBoundingClientRect().height).toBe(tile.getBoundingClientRect().height);
}
