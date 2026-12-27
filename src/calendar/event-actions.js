/* Per-event actions of the native Calendar: the pure rules, with no React and no DOM. */

/* A consumer action is prefixed on the native list, so a name of the consumer's ("delete", "activate")
   never runs a built-in action. */
const PREFIX = 'event:';
/* the `Menu` surface: 48dp rows, 8dp above and below, scrolling past 320dp; 200dp wide at least */
const ROW = 48;
const PAD = 16;
const MAX_H = 320;
const WIDTH = 200;
const EDGE = 8;

/** `accessibilityActions`: the event's own, then the consumer's enabled ones (there is no disabled state there). */
function mergeActions(own, actions) {
  if (!actions.length) return own;
  return own.concat(actions.filter((a) => !a.disabled).map((a) => ({name: PREFIX + a.name, label: a.label})));
}

/** The consumer's name behind an incoming `actionName`, or null for a built-in, unknown or disabled one. */
function consumerName(actionName, actions) {
  if (!actionName.startsWith(PREFIX)) return null;
  const name = actionName.slice(PREFIX.length);
  return actions.some((a) => a.name === name && !a.disabled) ? name : null;
}

const isMenuKey = (e) => e.key === 'ContextMenu' || (e.key === 'F10' && !!e.shiftKey);

/** The `GroupedMenu` of the events folded into one "+N": a group per event that has actions. `native` items name
    their event too, since a device's screen reader is not told which group an item is in. */
function foldGroups(entries, native) {
  return entries.filter((e) => e.actions.length).map((e) => ({
    key: e.key,
    label: e.heading,
    items: e.actions.map((a) => ({key: a.name, label: native ? `${a.label}, ${e.heading}` : a.label, disabled: !!a.disabled})),
  }));
}

/** Where the menu goes, in the calendar's own coordinates: `at` is the event, `box` the calendar. `height` is the
    drawn menu's, which wrapped labels make taller than its rows; without it the rows are counted. */
function menuPosition(at, box, rows, rtl, width = WIDTH, height) {
  const h = height ?? Math.min(MAX_H, rows * ROW + PAD);
  const x = rtl ? at.left + at.width - width : at.left;
  const left = Math.max(EDGE, Math.min(x, box.width - width - EDGE));
  const below = at.top + at.height;
  const above = at.top - h;
  const top = below + h <= box.height ? below : above >= 0 ? above : Math.max(EDGE, box.height - h - EDGE);
  return {left, top};
}

export {mergeActions, consumerName, isMenuKey, menuPosition, foldGroups};
export default {mergeActions, consumerName, isMenuKey, menuPosition, foldGroups};
