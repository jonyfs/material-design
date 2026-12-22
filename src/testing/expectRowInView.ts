import {expect, waitFor} from 'storybook/test';

/** The box that scrolls the rows: the list itself or the scroll view inside it. */
function scrollerOf(row: HTMLElement) {
  let box = row.parentElement;
  while (box && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
  if (!box || box.contains(document.scrollingElement)) throw new Error('expectRowInView: the list does not scroll, so this proves nothing');
  return box;
}

/** The whole row shows inside the list that scrolls it, and the page is still where it was. */
export async function expectRowInView(row: HTMLElement, pageY: number) {
  const list = scrollerOf(row);
  await waitFor(() => {
    const [r, l] = [row.getBoundingClientRect(), list.getBoundingClientRect()];
    expect(r.top, `${row.textContent}: top`).toBeGreaterThanOrEqual(l.top - 1);
    expect(r.bottom, `${row.textContent}: bottom`).toBeLessThanOrEqual(l.bottom + 1);
  });
  await expect(window.scrollY, 'the page did not move').toBe(pageY);
}
