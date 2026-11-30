/** Pure selection logic for grouped menus, free of React so it can be unit tested. */

/** The selection after activating `key` in a group of the given mode. Never mutates `selected`. */
export function nextSelection(mode, selected, key) {
  if (mode === 'multiple') return selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
  if (mode === 'single') return [key];
  return selected;
}

export function itemRole(mode) {
  return mode === 'multiple' ? 'menuitemcheckbox' : mode === 'single' ? 'menuitemradio' : 'menuitem';
}

/** `undefined` for plain items: a menuitem must not carry aria-checked. */
export function isChecked(mode, selected, key) {
  return mode === 'none' ? undefined : selected.includes(key);
}

/** Every item of every group in order, with its index across the whole menu. */
export function flattenGroups(groups) {
  const out = [];
  for (const g of groups) for (const item of g.items) out.push({groupKey: g.key, item, index: out.length});
  return out;
}
