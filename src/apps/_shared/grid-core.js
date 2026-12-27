/* Pure width logic for the shared Grid, free of React so node:test can cover it. */

const positive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/**
 * Next width to store after an onLayout report. A section hidden with `display: none` reports 0
 * (or nothing useful), so only a positive finite width replaces the previous one.
 * @param {number} prev
 * @param {number | undefined} next
 */
function keepWidth(prev, next) {
  return positive(next) ? next : prev;
}

/**
 * Column count for a measured width. Always at least 1: before the first layout (width 0), for a
 * non-finite or negative width, or when minItem + gap is not a positive finite number.
 */
function columnsForWidth(width, minItem, gap) {
  const divisor = minItem + gap;
  if (!positive(width) || !positive(divisor)) return 1;
  const cols = Math.floor((width + gap) / divisor);
  return Number.isFinite(cols) && cols > 1 ? cols : 1;
}

/** Layout of the Grid items: not ready (hidden, one column) until the first positive width. */
function itemLayout(width, minItem, gap) {
  const ready = positive(width);
  const columns = columnsForWidth(width, minItem, gap);
  return {ready, columns, itemWidth: ready ? (width - gap * (columns - 1)) / columns : null};
}

export {keepWidth, columnsForWidth, itemLayout};
export default {keepWidth, columnsForWidth, itemLayout};
