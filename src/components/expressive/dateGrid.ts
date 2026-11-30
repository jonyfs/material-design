export const GRID_COLUMNS = 7;
export const CARD_MAX_WIDTH = 360;
/** Horizontal padding of the card, per side. The weekday row and the grid add none of their own. */
export const CARD_PADDING = 12;

/**
 * Width of one day cell, from the card's measured width. The weekday row and the grid sit directly
 * inside the card padding, so the usable row is `min(card, 360) - 24`: 336 on a full card, which is
 * seven 48dp cells exactly. The row used to carry another 16dp of padding that this formula did not
 * subtract, so seven 48dp cells did not fit and the grid wrapped after six.
 *
 * Rounded down to 1/100dp so seven cells never sum to more than the row through floating point,
 * which would also wrap the seventh.
 */
export function gridCellWidth(cardWidth: number): number {
  const w = cardWidth > 0 ? Math.min(cardWidth, CARD_MAX_WIDTH) : CARD_MAX_WIDTH;
  return Math.floor(((w - CARD_PADDING * 2) / GRID_COLUMNS) * 100) / 100;
}
