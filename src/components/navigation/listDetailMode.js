/**
 * Which panes a list-detail layout shows, free of React so it can be unit tested.
 * Material window size classes: compact < 600, medium < 840, expanded >= 840. M3 shows both panes only
 * at expanded width; compact and medium show one pane at a time, so the default breakpoint is 840.
 */
export const DEFAULT_LIST_DETAIL_BREAKPOINT = 840;

/**
 * 'both'   list and detail side by side (width at or above the breakpoint);
 * 'detail' only the detail (narrower than the breakpoint and an item is selected);
 * 'list'   only the list (narrower than the breakpoint and nothing is selected).
 * An unknown width is treated as narrow, the safe single-pane layout.
 */
export function listDetailMode(width, selected, breakpoint = DEFAULT_LIST_DETAIL_BREAKPOINT) {
  if (width >= breakpoint) return 'both';
  return selected ? 'detail' : 'list';
}

/**
 * Where focus should go after `selected` or the layout changes, or null to leave it alone.
 * Opening the detail focuses the detail; closing it (back) returns focus to the list. Layout changes
 * alone never move focus.
 */
export function focusTarget(prevSelected, selected) {
  if (!prevSelected && selected) return 'detail';
  if (prevSelected && !selected) return 'list';
  return null;
}
