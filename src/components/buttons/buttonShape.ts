import type {ButtonSizeSpec} from './buttonSizes.ts';

/**
 * The shapes a button moves between, as positions on one axis. A spring runs along the axis and `radiusAt` turns its
 * position into a radius, so a button that changes size or grows with its label never re-aims the spring.
 */
export const PRESSED = 0;
export const SQUARE = 1;
export const FULL = 2;

/** The radius at each position. `half` is where a full corner starts to be visible: half the height. */
export type ShapeStops = {pressed: number; square: number; half: number; full: number};
type Corners = Record<'extraSmall' | 'small' | 'medium' | 'large' | 'extraLarge' | 'full', number>;

/** The M3 stops of a button drawn `height` dp tall. None is rounder than the pill, whatever the theme's shape scale. */
export function shapeStops(corner: Corners, spec: ButtonSizeSpec, height: number): ShapeStops {
  const half = Math.min(corner.full, height / 2);
  return {pressed: Math.min(corner[spec.pressed], half), square: Math.min(corner[spec.square], half), half, full: corner.full};
}

/**
 * The radius at position `at`. At rest a full corner is `shape.full` itself, a pill at any height. Once it moves it
 * starts from the real half height: a radius coming down from 9999 would look still for most of the run.
 */
export function radiusAt(at: number, {pressed, square, half, full}: ShapeStops): number {
  if (at >= FULL) return full;
  if (at <= PRESSED) return pressed;
  return at < SQUARE ? pressed + (square - pressed) * at : square + (half - square) * (at - SQUARE);
}

/** Which items start a line, from the top edge of each. An item that was not measured stays on the line before it. */
export function lineStarts(tops: (number | undefined)[]): number[] {
  const starts: number[] = [];
  let line: number | undefined;
  tops.forEach((top, i) => {
    if (i === 0 || (top !== undefined && line !== undefined && top > line + 1)) {
      starts.push(i);
      line = top;
    } else line ??= top;
  });
  return starts;
}
