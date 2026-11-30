export const GRID_COLUMNS = 7;

/**
 * Width of one day cell and one weekday cell: a seventh of the row, as a percentage rounded down so
 * seven cells never add up to more than 100% (which would wrap the seventh). The weekday row and the
 * grid sit directly inside the card padding, so on the full 360dp card (336dp of row) the cell is 48dp.
 *
 * It used to be a pixel width computed from `onLayout`. That is wrong on the first frame (the width is
 * not known yet) and it forgot the 8dp padding of the two rows, so seven 48dp cells did not fit and the
 * grid wrapped after six. A share of the row is right from the first frame at every width.
 */
export const CELL_BASIS = '14.2857%';
