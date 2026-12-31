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

/** Sizes of a time grid block, from the line heights of its title and time. The text grows with `fontScale`, so the
    minimum does too; a smaller text never takes a block under the touch target. */
function blockSizes(titleLine, timeLine, minEventHeight, fontScale) {
  const scale = Math.max(1, fontScale);
  /* one title line with its 2dp of padding above and below */
  const linePx = titleLine * scale + 4;
  return {
    linePx,
    tallPx: Math.max(linePx, minEventHeight * scale),
    /* under this the title and time share a row */
    shortBelow: 36 * scale,
    /* two title lines and the time, with 2dp of padding and 2dp of border above and below */
    twoLinesFrom: (2 * titleLine + timeLine) * fontScale + 8,
  };
}

/** Height of an hour in the time grid. It grows with the text, so a title line still fits in the time it stands for and
 *  large text packs events as the default size does. Smaller text does not shrink it. */
const scaledHourHeight = (hourHeight, fontScale) => hourHeight * Math.max(1, fontScale);

/** Minutes a block `px` tall covers, never under 20. The margin absorbs float error, which would otherwise turn
 *  exactly one hour into 61 minutes and push back-to-back events beside each other. */
const slotMinutesFor = (px, hourHeight) => Math.max(20, Math.ceil((px * 60) / hourHeight - 1e-6));

/** How much of the bottom of a block to leave unpainted so 2dp separate it from the event that follows: a block drawn
 *  at its minimum can fill its whole slot. The block itself, the touch target, keeps its height. */
const gapCut = (slotPx, heightPx) => Math.min(2, Math.max(0, 2 - (slotPx - heightPx)));

/** Gap under the "+N" line of a month day cell. */
const MORE_BOTTOM = 2;

/** Whether the "+N" line, `lineH` tall at the bottom of a `cellH` cell, stays clear of what ends at `headH`. */
const moreFitsUnder = (headH, lineH, cellH) => cellH >= headH + lineH + MORE_BOTTOM;

export {moreFitsUnder, MORE_BOTTOM, sizeClass, swipeDirection, chevronNames, arrowStep, blockSizes, scaledHourHeight, slotMinutesFor, gapCut};
export default {moreFitsUnder, MORE_BOTTOM, sizeClass, swipeDirection, chevronNames, arrowStep, blockSizes, scaledHourHeight, slotMinutesFor, gapCut};
