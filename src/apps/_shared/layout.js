/* Pure layout helpers for the app shell, free of React so node:test can cover them. */

/** Material 3 window size classes: compact < 600dp, medium 600-839, expanded >= 840. Copied here so the apps do not depend on src/calendar. */
function sizeClass(width) {
  return width < 600 ? 'compact' : width < 840 ? 'medium' : 'expanded';
}

/** Container widths used by the `device` story arg. `auto` fills the canvas. */
const DEVICE_WIDTHS = {phone: 360, tablet: 768, desktop: 1280};
/** Matching heights, used by the story frame so a phone looks like a phone. */
const DEVICE_HEIGHTS = {phone: 640, tablet: 1024, desktop: 800};

/** @param {'phone'|'tablet'|'desktop'|'auto'} device */
function deviceWidth(device) {
  return DEVICE_WIDTHS[device];
}

/** @param {'phone'|'tablet'|'desktop'|'auto'} device */
function deviceHeight(device) {
  return DEVICE_HEIGHTS[device];
}

/**
 * M3 canonical-layout decision from the container width.
 * compact: bar + push detail; medium: rail + push detail; expanded: drawer + list-detail pane.
 */
function appLayout(width) {
  const sc = sizeClass(width);
  return {
    sizeClass: sc,
    nav: sc === 'compact' ? 'bar' : sc === 'medium' ? 'rail' : 'drawer',
    detail: sc === 'expanded' ? 'pane' : 'push',
  };
}

/**
 * Readings per block for a ScrubStrip, so each block is a 48dp touch target. `per` is the caller's grouping; on a
 * strip too narrow for that many blocks it rises to the smallest grouping that fits. Before the strip is measured
 * (`width` 0) the caller's value stands.
 * @param {number} count readings
 * @param {number} per the caller's readings per block
 * @param {number} width measured strip width in dp
 * @param {number} [min] minimum block width in dp
 */
function scrubPer(count, per, width, min = 48) {
  const asked = Math.max(1, Math.floor(per) || 1);
  if (!(width > 0) || !(count > 0)) return asked;
  const fit = Math.floor(width / min);
  if (fit < 1) return Math.max(asked, count);
  return Math.max(asked, Math.ceil(count / fit));
}

export {appLayout, DEVICE_WIDTHS, DEVICE_HEIGHTS, deviceWidth, deviceHeight, scrubPer};
export default {appLayout, DEVICE_WIDTHS, DEVICE_HEIGHTS, deviceWidth, deviceHeight, scrubPer};
