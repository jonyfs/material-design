/* Pure keyboard rules for the app shell (web), free of React so node:test can cover them. */

const EDITABLE_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];
const EDITABLE_ROLES = ['textbox', 'combobox', 'searchbox', 'spinbutton'];
/** Widgets that own Escape while they are open. A key from inside one is theirs, not the shell's. */
const OVERLAY_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"]';

function isEditable(t) {
  if (!t) return false;
  if (EDITABLE_TAGS.includes(String(t.tagName).toUpperCase())) return true;
  if (t.isContentEditable) return true;
  const role = typeof t.getAttribute === 'function' ? t.getAttribute('role') : null;
  return EDITABLE_ROLES.includes(role);
}

function insideOverlay(t) {
  return !!(t && typeof t.closest === 'function' && t.closest(OVERLAY_SELECTOR));
}

/**
 * Should this keydown pop the route? Escape or Alt+ArrowLeft, unless another widget already handled it
 * (defaultPrevented), or it comes from a text field or from inside an open dialog, menu or listbox.
 */
function shouldGoBack(e) {
  if (!e) return false;
  const isBack = e.key === 'Escape' || (e.altKey && e.key === 'ArrowLeft');
  if (!isBack || e.defaultPrevented) return false;
  return !isEditable(e.target) && !insideOverlay(e.target);
}

export {shouldGoBack, isEditable, insideOverlay};
export default {shouldGoBack, isEditable, insideOverlay};
