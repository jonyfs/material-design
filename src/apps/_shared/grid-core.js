/* Pure width logic for the shared Grid, free of React so node:test can cover it. */

/**
 * Next width to store after an onLayout report. A section hidden with `display: none` reports 0
 * (or nothing useful), so only a positive finite width replaces the previous one.
 * @param {number} prev
 * @param {number | undefined} next
 */
function keepWidth(prev, next) {
  return typeof next === 'number' && Number.isFinite(next) && next > 0 ? next : prev;
}

/** Column count for a measured width; one column until the first layout (width 0). */
function gridColumns(width, minItem, gap) {
  return Math.max(1, Math.floor((width + gap) / (minItem + gap)));
}

module.exports = {keepWidth, gridColumns};
