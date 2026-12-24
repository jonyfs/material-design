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

/** Where the menu goes, in the calendar's own coordinates: `at` is the event, `box` the calendar. */
function menuPosition(at, box, rows, rtl) {
  const h = Math.min(MAX_H, rows * ROW + PAD);
  const x = rtl ? at.left + at.width - WIDTH : at.left;
  const left = Math.max(EDGE, Math.min(x, box.width - WIDTH - EDGE));
  const below = at.top + at.height;
  const above = at.top - h;
  const top = below + h <= box.height ? below : above >= 0 ? above : Math.max(EDGE, box.height - h - EDGE);
  return {left, top};
}

module.exports = {mergeActions, consumerName, isMenuKey, menuPosition};
