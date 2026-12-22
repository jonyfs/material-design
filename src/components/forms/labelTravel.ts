/** Where a field's label is drawn in one of its two states, in the coordinates of the box that holds it. `start` is where its text begins. */
export type LabelSpot = {fontSize: number; lineHeight: number; top: number; start: number};

/**
 * The transform that draws a label laid out at `to` where it was at `from`. The label is always laid out at its final
 * place and size, and the transform goes from this to nothing, so the end is plain layout: the text is never left scaled.
 *
 * The origin is the top start corner of the box, and `x` grows away from the start edge. The middles of the two lines
 * are matched, not their tops, because the line heights do not scale with the type (16/24 and 12/16). `fontScale` is the
 * system text size: it scales the lines and not the tops.
 */
export function labelTravel(from: LabelSpot, to: LabelSpot, fontScale = 1): {scale: number; x: number; y: number} {
  const middle = (s: LabelSpot) => s.top + (s.lineHeight * fontScale) / 2;
  const scale = from.fontSize / to.fontSize;
  return {scale, x: from.start - scale * to.start, y: middle(from) - scale * middle(to)};
}
