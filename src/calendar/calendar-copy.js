/* Pure copy and layout helpers for the Calendar, free of React so node:test can cover them.
   Rules live in docs/ui-copy-guidelines.md. */

/** The locale the Calendar uses when none is given. English, like every other string in this repo. */
const DEFAULT_LOCALE = 'en';

/** Merge label dictionaries. A later source wins. An explicit empty string is a deliberate blank and
    wins too; null, undefined, and a string where a formatter function is expected (or the reverse)
    are ignored so a bad override never breaks the UI. */
function mergeLabels(base, ...sources) {
  const out = {...base};
  for (const src of sources) {
    if (!src) continue;
    for (const k of Object.keys(src)) {
      const v = src[k];
      if (v == null) continue;
      if (k in out && typeof out[k] !== typeof v) continue;
      out[k] = v;
    }
  }
  return out;
}

/** A title without the year when every date in it falls in `currentYear`, so a phone title fits.
    The year is never cut out of a finished string: the same formatter is built again without its
    `year` option, so each locale keeps its own word order and connectors ("12 – 18 de nov.",
    "11月"). Dates in another year, or a range across two years, return the full title. */
function compactTitle(locale, options, start, end, currentYear) {
  const base = {timeZone: 'UTC', ...options};
  const years = [start, end].filter(Boolean).map((d) => d.getUTCFullYear());
  if (!base.year || years.some((y) => y !== currentYear)) return fmt(locale, base, start, end);
  const {year, ...rest} = base;
  const out = fmt(locale, rest, start, end);
  /* belt and braces: a locale that still prints the year (no year-less pattern) keeps the full title */
  return out.includes(String(currentYear)) ? fmt(locale, base, start, end) : out;
}

function fmt(locale, options, start, end) {
  const f = new Intl.DateTimeFormat(locale, options);
  return end && typeof f.formatRange === 'function' ? f.formatRange(start, end) : f.format(start);
}

/** Scroll padding that keeps the last row clear of the floating action button (56dp + 16dp + 16dp). */
function bottomInset(fabShown) {
  return fabShown ? 88 : 0;
}

/** The empty-state hint names the "New event" control, so it only shows when that control exists. */
function showEmptyHint({fab, readOnly}) {
  return Boolean(fab) && !readOnly;
}

/** An event's accessible name, for WCAG 2.5.3 Label in Name: the text the event shows, in the order it
    shows it, then the rest of `parts` (title, time, date, place, calendar, status) in speaking order.
    `shown` lists the visible strings in display order. The last one may be the start of `time` (the
    time part), and then `time` is spoken in its place ("9:00 AM" shown becomes "9:00 AM – 9:30 AM"). No
    other part stands in for a prefix: "Mon" shown never pulls "Monday, November 2" forward. A part
    already spoken is not repeated, and empty strings are skipped. Joined with ", ". */
function eventName(shown, parts, time) {
  const rest = parts.filter(Boolean);
  const out = [];
  shown.filter(Boolean).forEach((s, i, all) => {
    const last = i === all.length - 1;
    const at = rest.findIndex((p) => p === s || (last && Boolean(time) && p === time && p.startsWith(s)));
    out.push(at < 0 ? s : rest.splice(at, 1)[0]);
  });
  return [...out, ...rest].join(', ');
}

/** The "+N more" chip's text. Under 72dp at 1x, "+12 more" wraps or clips in a one-line chip, so a narrow chip
    shows the bare count ("+1156"), as the month cell does. The label is labelSmall with no font-scale cap, so at
    2x it is twice as wide and the threshold doubles with it; a scale under 1 never lowers it. */
function moreLabel(width, n, more, fontScale = 1) {
  const scale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;
  return width < 72 * scale ? `+${n}` : more(n);
}

/** A month cell's accessible name, for WCAG 2.5.3 Label in Name. A cell that shows only its number is "date, N events"
    (and the holiday). One that also shows a holiday, a description (`note`) or the "+N more" text says what it shows first,
    in that order, because the date's own words depend on the locale: "2, +3 more, Monday, November 2, 2026, 5 events".
    `shownMore` is the drawn text; a bare "+3" is spoken in full when the label starts with it. `reason` says why a day
    cannot be picked and comes last, unless the cell already shows it. A count of zero is noise on a day that is picked
    (`picking`) or described (`note`), so it is left out there. `selected` is the word for a picked day whose button carries
    no toggle state, and follows the date. */
function monthDayName({num, full, events, count, picking, note, reason, holiday, holidayShown, hidden, shownMore, more, selected}) {
  const label = hidden ? more(hidden) : '';
  const said = hidden ? (label.startsWith(shownMore) ? label : shownMore) : '';
  const shown = [holidayShown ? holiday : '', note, said].filter(Boolean);
  const counted = count === 0 && (picking || note) ? '' : events;
  return [...(shown.length ? [num, ...shown] : []), full, selected, counted, holidayShown ? '' : holiday, reason === note ? '' : reason].filter(Boolean).join(', ');
}

/** `dayList` and `dayGo` are newer than `dayView`: an app that names only the latter keeps its own words for all
    three. `base` is what `mergeLabels` started from. */
function fillDayNames(merged, base) {
  if (merged.dayView === base.dayView) return merged;
  const out = {...merged};
  for (const k of ['dayList', 'dayGo']) if (out[k] === base[k]) out[k] = merged.dayView;
  return out;
}

export {fillDayNames, monthDayName, mergeLabels, compactTitle, bottomInset, DEFAULT_LOCALE, showEmptyHint, eventName, moreLabel};
export default {fillDayNames, monthDayName, mergeLabels, compactTitle, bottomInset, DEFAULT_LOCALE, showEmptyHint, eventName, moreLabel};
