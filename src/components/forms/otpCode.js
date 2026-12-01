/**
 * Cleans text typed or pasted into a one-time code field, free of React so it can be unit tested.
 * Characters that are not part of the code (spaces, dashes, and letters when the code is digits only) are
 * dropped FIRST and the result is cut to `length` AFTER. The order matters: a native `maxLength` cuts the raw
 * text before this runs, so a pasted "123 456" arrived as "123 45" and ended up as 12345 and `onComplete`
 * never fired.
 */
export function cleanCode(text, length, alphanumeric = false) {
  const raw = typeof text === 'string' ? text : '';
  return (alphanumeric ? raw.replace(/[^0-9a-z]/gi, '').toUpperCase() : raw.replace(/\D/g, '')).slice(0, length);
}

/**
 * Height of the caret in the active empty cell: 24dp at the default font size, growing with the system font
 * scale up to the dense cap of 2x (the digit does the same), never below 24dp.
 */
export function caretHeight(fontScale, cap = 2) {
  const s = Number.isFinite(fontScale) ? fontScale : 1;
  return Math.round(24 * Math.min(cap, Math.max(1, s)));
}
