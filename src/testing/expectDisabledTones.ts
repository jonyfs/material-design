import {expect} from 'storybook/test';
import {state as stateTokens} from '../theme/tokens.js';
import {toneOf} from './ToneProbes';

/** The theme's disabled opacities. A story whose theme overrides `state` passes its own. */
type DisabledState = {disabledContent: number; disabledContainer: number};

/** Whether a computed `opacity` is the token `value` (the browser serialises 0.38 as "0.38"; compare as numbers). */
const isOpacity = (css: string, value: number) => Math.abs(parseFloat(css) - value) < 0.001;

/**
 * Web: a disabled outlined button follows the M3 disabled tones as they render, not as the source
 * spells them (#230, #210). The root is not faded, the content is faded once to 38%, and the outline
 * layer covers exactly the button's border box (so its inset matches the border width).
 */
export async function expectOutlinedDisabledTones(button: HTMLElement, state: DisabledState = stateTokens) {
  await expect(getComputedStyle(button).opacity).toBe('1');
  const children = Array.from(button.children) as HTMLElement[];
  const content = children.filter((c) => isOpacity(getComputedStyle(c).opacity, state.disabledContent));
  await expect(content).toHaveLength(1);
  const layer = children.find((c) => {
    const s = getComputedStyle(c);
    return s.position === 'absolute' && s.borderTopWidth !== '0px' && isOpacity(s.opacity, state.disabledContainer);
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
export async function expectDisabledTones(root: HTMLElement, {content = 0, container = 0, state = stateTokens}: {content?: number; container?: number; state?: DisabledState}) {
  await expect(getComputedStyle(root).opacity, 'root opacity').toBe('1');
  const at = (o: number) => (Array.from(root.querySelectorAll('*')) as HTMLElement[]).filter((n) => isOpacity(getComputedStyle(n).opacity, o));
  const faded = {content: at(state.disabledContent), container: at(state.disabledContainer)};
  await expect(faded.content, 'content nodes at disabledContent').toHaveLength(content);
  await expect(faded.container, 'container nodes at disabledContainer').toHaveLength(container);
  for (const n of [...faded.content, ...faded.container]) {
    for (let p = n.parentElement; p && p !== root; p = p.parentElement) {
      await expect(getComputedStyle(p).opacity, 'a faded node has no faded ancestor').toBe('1');
    }
  }
  return faded;
}

/**
 * Web: a disabled slider (Slider, VerticalSlider, RangeSlider) follows the M3 disabled tones with no root opacity
 * (#210): the active track and the handles are on-surface at disabledContent and the inactive track is on-surface at
 * disabledContainer, each faded once. Needs the `withToneProbes` decorator.
 */
export async function expectSliderTones(canvasElement: HTMLElement, root: HTMLElement, content: number, container: number) {
  const t = await expectDisabledTones(root, {content, container});
  const on = toneOf(canvasElement, 'onSurface');
  for (const n of [...t.content, ...t.container]) await expect(getComputedStyle(n).backgroundColor).toBe(on);
}
