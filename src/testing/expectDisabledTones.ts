import {expect} from 'storybook/test';

/**
 * Web: a disabled outlined button follows the M3 disabled tones as they render, not as the source
 * spells them (#230, #210). The root is not faded, the content is faded once to 38%, and the outline
 * layer covers exactly the button's border box (so its inset matches the border width).
 */
export async function expectOutlinedDisabledTones(button: HTMLElement) {
  await expect(getComputedStyle(button).opacity).toBe('1');
  const children = Array.from(button.children) as HTMLElement[];
  const content = children.filter((c) => getComputedStyle(c).opacity === '0.38');
  await expect(content).toHaveLength(1);
  const layer = children.find((c) => {
    const s = getComputedStyle(c);
    return s.position === 'absolute' && s.borderTopWidth !== '0px' && s.opacity === '0.12';
  });
  await expect(layer, 'outline layer at 12%').toBeTruthy();
  const a = button.getBoundingClientRect();
  const b = layer!.getBoundingClientRect();
  for (const k of ['left', 'top', 'width', 'height'] as const) {
    await expect(Math.abs(a[k] - b[k]), `outline layer ${k}`).toBeLessThan(0.5);
  }
}
