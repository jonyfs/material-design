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

/**
 * Web: a disabled control follows the M3 disabled tones with no node or root opacity (#210). The
 * root is not faded; exactly `content` nodes are faded to 38% (disabledContent) and exactly
 * `container` nodes to 12% (disabledContainer); and no faded node sits inside another faded node,
 * so no tone is multiplied by a second opacity. Returns the faded nodes so a story can check their
 * colour too.
 */
export async function expectDisabledTones(root: HTMLElement, {content = 0, container = 0}: {content?: number; container?: number}) {
  await expect(getComputedStyle(root).opacity, 'root opacity').toBe('1');
  const faded = (Array.from(root.querySelectorAll('*')) as HTMLElement[]).filter((n) => {
    const o = getComputedStyle(n).opacity;
    return o === '0.38' || o === '0.12';
  });
  const at = (o: string) => faded.filter((n) => getComputedStyle(n).opacity === o);
  await expect(at('0.38'), 'content nodes at 38%').toHaveLength(content);
  await expect(at('0.12'), 'container nodes at 12%').toHaveLength(container);
  for (const n of faded) {
    for (let p = n.parentElement; p && p !== root; p = p.parentElement) {
      await expect(getComputedStyle(p).opacity, 'a faded node has no faded ancestor').toBe('1');
    }
  }
  return {content: at('0.38'), container: at('0.12')};
}
