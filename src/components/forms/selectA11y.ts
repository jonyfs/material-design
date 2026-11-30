/**
 * The trigger's accessible name: the label, then the chosen value (the placeholder while nothing is
 * chosen), then the error text. A screen reader used to read only the label, so a filled field and an
 * empty one sounded the same. The visible text of the trigger (label and value) stays inside the name,
 * which is what WCAG 2.5.3 "label in name" and axe `label-content-name-mismatch` ask for.
 */
export function selectName({label, valueText, placeholder, errorText}: {label?: string; valueText?: string; placeholder?: string; errorText?: string}): string | undefined {
  const parts = [label, valueText || placeholder, errorText].filter((p): p is string => !!p);
  return parts.length ? parts.join(', ') : undefined;
}

/**
 * Typeahead for an open list: the index of the next label that starts with what was typed, or -1.
 * A single character cycles from the item after the current one (press `c` again for the next "C..."
 * entry); a longer buffer keeps the current item if it still matches. Wraps around, ignores case.
 */
export function typeaheadIndex(labels: string[], typed: string, current: number): number {
  const q = typed.toLowerCase();
  if (!q || !labels.length) return -1;
  const from = q.length === 1 ? current + 1 : current;
  for (let n = 0; n < labels.length; n++) {
    const i = (((from + n) % labels.length) + labels.length) % labels.length;
    if (labels[i]!.toLowerCase().startsWith(q)) return i;
  }
  return -1;
}
