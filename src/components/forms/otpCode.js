/* A group is digit parts with no Latin letter between them. A code is usually written whole or in parts of one size
   ("482915", "482 915", "12 34 56"), so the first of those wins. A date such as 25/12/26 is three parts of 2, so three
   or more parts of 1 or 2 digits count only with nothing but spaces between them, and nothing of that size spaced on
   either side (a phone number). Failing that, the first stretch of whole parts that adds up, so that any other
   separator still joins. */
const spaced = separator => /^\s+$/.test(separator ?? '');
// a neighbour on another line is not part of the number
const spacedOnLine = separator => /^[^\S\r\n]+$/.test(separator ?? '');

function evenRun(parts, separators, i, length) {
  const size = parts[i].length;
  const count = length / size;
  if (!Number.isInteger(count)) return undefined;
  const run = parts.slice(i, i + count);
  if (run.length < count || run.some(part => part.length !== size)) return undefined;
  if (count > 2 && size < 3) {
    if (!separators.slice(i, i + count - 1).every(spaced)) return undefined;
    if (spacedOnLine(separators[i - 1]) && parts[i - 1].length === size) return undefined;
    if (spacedOnLine(separators[i + count - 1]) && parts[i + count]?.length === size) return undefined;
  }
  return run.join('');
}

function findRun(raw, length) {
  const found = raw.match(/\d+(?:[^0-9A-Za-z]+\d+)*/g) ?? [];
  const groups = found.map(group => group.match(/\d+/g));
  const separators = found.map(group => group.split(/\d+/).slice(1, -1));
  for (const [g, parts] of groups.entries()) {
    for (let i = 0; i < parts.length; i++) {
      const run = evenRun(parts, separators[g], i, length);
      if (run) return run;
    }
  }
  for (const parts of groups) {
    for (let from = 0; from < parts.length; from++) {
      let run = '';
      for (let i = from; i < parts.length && run.length < length; i++) run += parts[i];
      if (run.length === length) return run;
    }
  }
  return undefined;
}

/**
 * Cleans text typed or pasted into a one-time code field, free of React so it can be unit tested.
 * Characters that are not part of the code (spaces, dashes, and letters when the code is digits only) are
 * dropped FIRST and the result is cut to `length` AFTER. The order matters: a native `maxLength` cuts the raw
 * text before this runs, so a pasted "123 456" arrived as "123 45" and ended up as 12345 and `onComplete`
 * never fired.
 *
 * A pasted sentence has other digits ("Your 2-step code is 482 915"), so for a digit code a run of exactly `length`
 * digits is looked for (whole parts only). One written whole or in parts of one size wins over one split any other way
 * (three or more parts of 1 or 2 digits must be split by spaces only, unlike a date), so a full date before the code is
 * passed over at 6 and 8 digits; among equals the first wins, because a reference number or a date usually follows the
 * code. Still ambiguous: a 4 digit code after a date or a year (the year is a run of 4 itself), and an 8 digit code in
 * two halves of 4 right after a date ending in its year ("25/12/2026 1234 5678"). Without any such run, and for
 * alphanumeric codes (where any word of that length would match), the
 * text is cleaned and cut as above.
 */
export function cleanCode(text, length, alphanumeric = false) {
  const raw = typeof text === 'string' ? text : '';
  if (alphanumeric) return raw.replace(/[^0-9a-z]/gi, '').toUpperCase().slice(0, length);
  const run = findRun(raw, length);
  return (run ?? raw.replace(/\D/g, '')).slice(0, length);
}

/** Whether `text` is `code` with something put in, at any place, and nothing taken out: what typing or pasting without a selection gives. */
export function isInsertion(text, code) {
  if (text.length <= code.length) return false;
  for (let i = 0; i <= code.length; i++) if (text.startsWith(code.slice(0, i)) && text.endsWith(code.slice(i))) return true;
  return false;
}

/**
 * Height of the caret in the active empty cell: 24dp at the default font size, growing with the system font
 * scale up to the dense cap of 2x (the digit does the same), never below 24dp.
 */
export function caretHeight(fontScale, cap = 2) {
  const s = Number.isFinite(fontScale) ? fontScale : 1;
  return Math.round(24 * Math.min(cap, Math.max(1, s)));
}
