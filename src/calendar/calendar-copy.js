/* Pure copy and layout helpers for the Calendar, free of React so node:test can cover them.
   Rules live in docs/ui-copy-guidelines.md. */

/** Merge label dictionaries. A later source wins, but a blank value, or a string where a formatter
    function is expected (and the reverse), is ignored so a bad override never breaks the UI. */
function mergeLabels(base, ...sources) {
  const out = {...base};
  for (const src of sources) {
    if (!src) continue;
    for (const k of Object.keys(src)) {
      const v = src[k];
      if (v == null || v === '') continue;
      if (k in out && typeof out[k] !== typeof v) continue;
      out[k] = v;
    }
  }
  return out;
}

/** "1 event", "2 events". English rule; other locales override the formatter through `labels`. */
function plural(n, one, other) {
  return `${n} ${n === 1 ? one : other}`;
}

/** Drop the year from a formatted title when it is the current year, so a phone title fits one line. */
function trimYear(title, currentYear) {
  const s = String(title);
  if (s.trim() === String(currentYear)) return s;
  const years = s.match(/\b(?:19|20)\d{2}\b/g) || [];
  if (!years.length || years.some((y) => Number(y) !== currentYear)) return s;
  return s.replace(/,?\s*\b(?:19|20)\d{2}\b/g, '').trim();
}

/** Scroll padding that keeps the last row clear of the floating action button (56dp + 16dp + 16dp). */
function bottomInset(fabShown) {
  return fabShown ? 88 : 0;
}

/** Cut at a word boundary when one exists inside the budget; always end with an ellipsis if cut. For
    labels that are not critical. Critical text wraps instead (see the guidelines). */
function clampText(text, max) {
  const s = String(text);
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return (sp > 0 ? cut.slice(0, sp) : cut) + '…';
}

module.exports = {mergeLabels, plural, trimYear, bottomInset, clampText};
