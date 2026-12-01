/**
 * The trigger's accessible name: the label, then the chosen value (the placeholder while nothing is
 * chosen), then the error text. A screen reader used to read only the label, so a filled field and an
 * empty one sounded the same. The visible text of the trigger (label and value) stays inside the name,
 * which is what WCAG 2.5.3 "label in name" and axe `label-content-name-mismatch` ask for.
 */
export function selectName({label, valueText, placeholder, errorText}: {label?: string | undefined; valueText?: string | undefined; placeholder?: string | undefined; errorText?: string | undefined}): string | undefined {
  const parts = [label, valueText || placeholder, errorText].filter((p): p is string => !!p);
  return parts.length ? parts.join(', ') : undefined;
}

/**
 * Typeahead for an open list: the index of the next label that starts with what was typed, or -1.
 * A single character cycles from the item after the current one (press `c` again for the next "C..."
 * entry); a longer buffer keeps the current item if it still matches. Wraps around, ignores case.
 */
export function typeaheadIndex(labels: string[], typed: string, current: number): number {
  let q = typed.toLowerCase();
  /* The same letter again ("cc") is a request for the next match of "c", not for a label starting "cc". */
  if (q.length > 1 && [...q].every((ch) => ch === q[0])) q = q[0]!;
  if (!q || !labels.length) return -1;
  const from = q.length === 1 ? current + 1 : current;
  for (let n = 0; n < labels.length; n++) {
    const i = (((from + n) % labels.length) + labels.length) % labels.length;
    if (labels[i]!.toLowerCase().startsWith(q)) return i;
  }
  return -1;
}

export type TypeaheadState = {text: string; at: number};
export const TYPEAHEAD_PAUSE = 700;

/**
 * One key press of a listbox typeahead. A printable key extends the buffer (restarted after a 700 ms
 * pause) and returns the matching index; any other key (arrows, Home, End, Tab, Enter) clears it. A letter
 * with no match clears it too, so the next letter starts afresh instead of extending a dead prefix.
 */
export function typeaheadStep(prev: TypeaheadState, key: string, now: number, labels: string[], current: number): {state: TypeaheadState; index: number} {
  if (key.length !== 1 || key === ' ') return {state: {text: '', at: now}, index: -1};
  const text = (now - prev.at > TYPEAHEAD_PAUSE ? '' : prev.text) + key;
  const index = typeaheadIndex(labels, text, current);
  return {state: {text: index < 0 ? '' : text, at: now}, index};
}
