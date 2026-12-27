/* Pure responsive helpers for the Calendar, kept free of React so node:test can cover them. */

/** Material 3 window size classes: compact < 600dp, medium 600-839, expanded >= 840. */
function sizeClass(width) {
  return width < 600 ? 'compact' : width < 840 ? 'medium' : 'expanded';
}

/** +1 = next period, -1 = previous, 0 = not a swipe. A swipe is mostly horizontal and at least 50dp long. */
function swipeDirection(dx, dy, rtl) {
  if (Math.abs(dx) < 50 || Math.abs(dx) < 2 * Math.abs(dy)) return 0;
  const d = dx < 0 ? 1 : -1;
  return rtl ? -d : d;
}

/** Icon names for the previous and next chevrons. They swap under RTL so each still points the way the page turns. */
function chevronNames(rtl) {
  return rtl ? {prev: 'chevron_right', next: 'chevron_left'} : {prev: 'chevron_left', next: 'chevron_right'};
}

/** Step for a horizontal arrow key: +1 toward the later date, -1 toward the earlier, 0 for any other key. Mirrored under RTL. */
function arrowStep(key, rtl) {
  if (key !== 'ArrowRight' && key !== 'ArrowLeft') return 0;
  const d = key === 'ArrowRight' ? 1 : -1;
  return rtl ? -d : d;
}

export {sizeClass, swipeDirection, chevronNames, arrowStep};
export default {sizeClass, swipeDirection, chevronNames, arrowStep};
