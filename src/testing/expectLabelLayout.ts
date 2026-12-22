import {expect, within} from 'storybook/test';

/**
 * A field label's type size and its place against the value, measured. `rest`: centred on the value's line. `inside`: floating
 * above the value without touching it. `notch`: floating, centred on the container's top edge.
 */
export async function expectLabelLayout(root: HTMLElement, name: string, place: 'rest' | 'inside' | 'notch', fontSize: number, lineHeight: number) {
  const input = within(root).getByRole('textbox', {name});
  const label = within(root).getByText(name);
  const cs = getComputedStyle(label);
  await expect(cs.fontSize).toBe(fontSize + 'px');
  await expect(cs.lineHeight).toBe(lineHeight + 'px');
  const l = label.getBoundingClientRect();
  const i = input.getBoundingClientRect();
  const pad = getComputedStyle(input);
  const valueTop = i.top + parseFloat(pad.paddingTop);
  const valueBottom = i.bottom - parseFloat(pad.paddingBottom);
  const middle = (l.top + l.bottom) / 2;
  /* The layer around the label's line (the element with `dir`) fills the container's height, so its top is the container's top edge. */
  const box = label.closest('[dir]')!.parentElement!.getBoundingClientRect();
  if (place === 'rest') await expect(Math.abs(middle - (box.top + box.bottom) / 2)).toBeLessThanOrEqual(0.5);
  if (place === 'inside') await expect(l.bottom).toBeLessThanOrEqual(valueTop + 0.5);
  if (place === 'notch') await expect(Math.abs(middle - box.top)).toBeLessThanOrEqual(0.5);
  await expect(valueBottom - valueTop).toBeGreaterThan(0);
}
