// Does a control lack an accessible name? Shared by Button and ToggleButton for their development warning.
// `null`, `undefined`, booleans and blank strings render no text, so none of them is a name; an empty-string child
// used to count as one. An element child counts, because it may carry text.
const blank = (v) => v == null || typeof v === 'boolean' || (typeof v === 'string' && v.trim() === '');
const named = (c) => (Array.isArray(c) ? c.some(named) : !blank(c));

export function missingName({label, ariaLabel, children}) {
  return blank(label) && blank(ariaLabel) && !named(children);
}
