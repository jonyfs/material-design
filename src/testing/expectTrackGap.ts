import {expect} from 'storybook/test';

/** The keyboard ring reaches 5dp past the handle (3dp ring, 2dp offset). */
const RING_EXTENT = 5;
/** M3 SliderTokens: the space between the handle and the track on each side. */
const GAP = 6;

const overlaps = (a: DOMRect, b: DOMRect, by: number) =>
  Math.min(a.right + by, b.right) - Math.max(a.left - by, b.left) > 0.5
  && Math.min(a.bottom + by, b.bottom) - Math.max(a.top - by, b.top) > 0.5;

/**
 * No track segment under the handle's focus ring, and the M3 gap between the handle's edge and the nearest segment.
 * The boxes are the drawn ones, so a segment of no size never counts.
 */
export async function expectTrackGap(root: HTMLElement, handle: HTMLElement) {
  const h = handle.getBoundingClientRect();
  const segments = [...root.querySelectorAll<HTMLElement>('[data-testid="slider-track"]')]
    .map((s) => s.getBoundingClientRect())
    .filter((s) => s.width > 0.5 && s.height > 0.5);
  await expect(segments.length).toBeGreaterThan(0);
  for (const s of segments) await expect(overlaps(h, s, RING_EXTENT)).toBe(false);
  for (const s of segments) await expect(overlaps(h, s, GAP - 0.5)).toBe(false);
  return segments;
}

/** The distance from the handle to the nearest drawn segment along either axis. */
export function nearestSegment(handle: HTMLElement, segments: DOMRect[]) {
  const h = handle.getBoundingClientRect();
  return Math.min(...segments.map((s) => Math.max(s.left - h.right, h.left - s.right, s.top - h.bottom, h.top - s.bottom)));
}
