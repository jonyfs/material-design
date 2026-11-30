import {expect} from 'storybook/test';
import {controlsIn, findStolenPresses, measureHitTarget, MIN_HIT} from './hitTarget.js';

export type TargetSize = {
  /** Minimum measured hit height in dp. Default 48. */
  height?: number;
  /** Minimum measured hit width in dp. Default 48. Lower it only for a documented cap. */
  width?: number;
};

/**
 * Asserts that a control answers presses over at least `width` x `height` dp, measured with
 * `elementFromPoint` probes (see `hitTarget.js`), not read from styles. A one-pixel tolerance absorbs
 * sub-pixel layout. The defaults are the M3 48dp minimum; a control that cannot reach it without
 * overlapping a neighbour passes the documented cap instead.
 */
export function expectHitTarget(el: Element | null, {height = MIN_HIT, width = MIN_HIT}: TargetSize = {}) {
  expect(el).not.toBeNull();
  const m = measureHitTarget(el as Element);
  expect(m, 'the centre of the control is covered by another element').not.toBeNull();
  const got = m as NonNullable<typeof m>;
  expect(got.height, `hit height ${got.height} (visual ${got.visual.height})`).toBeGreaterThanOrEqual(height - 1);
  expect(got.width, `hit width ${got.width} (visual ${got.visual.width})`).toBeGreaterThanOrEqual(width - 1);
  return got;
}

/** No control's own surface is answered by another control: an extended target never reaches into a neighbour. */
export function expectNoStolenPresses(root: ParentNode) {
  expect(findStolenPresses(root)).toEqual([]);
}

/** Every enabled control under `root` meets `size`, and none steals a neighbour's presses. */
export function expectAllTargets(root: ParentNode, size: TargetSize = {}) {
  const all = controlsIn(root);
  expect(all.length).toBeGreaterThan(0);
  for (const el of all) expectHitTarget(el, size);
  expectNoStolenPresses(root);
}
