/**
 * Safe formatters for AppointmentCard (#213). An unknown time zone, an unknown currency or a bad date
 * used to throw a RangeError out of the card's render. They now fall back, and an invalid date shows a dash.
 */
export function formatTime(locale, timeZone, date) {
  if (Number.isNaN(date.getTime())) return '—';
  const opts = {hour: '2-digit', minute: '2-digit', timeZone};
  try {
    return new Intl.DateTimeFormat(locale, opts).format(date);
  } catch {
    // Unknown time zone: format in the device's zone rather than failing the whole card.
    return new Intl.DateTimeFormat(locale, {hour: '2-digit', minute: '2-digit'}).format(date);
  }
}

export function formatMoney(locale, currency, amount) {
  try {
    return new Intl.NumberFormat(locale, {style: 'currency', currency, maximumFractionDigits: 0}).format(amount);
  } catch {
    return String(amount);
  }
}

/* Narrower than this the time column, rule, avatar and status column leave the name no room (#374). */
const COMPACT_BELOW = 360;
/* A stacked card returns to the row only from here. The gap is wider than a scrollbar: the shorter stacked card
   can remove the scrollbar that pushed it under COMPACT_BELOW, and with one threshold it then flips forever. */
const ROW_FROM = 384;

/**
 * Whether a card `width` dp wide stacks, given whether it is stacked now. The text grows with the system size and the
 * columns with it, so both widths do too, and the gap between them. No cap: the card's text has none.
 * @param {number} width
 * @param {boolean} was
 * @param {number} [fontScale]
 */
export function isCompact(width, was, fontScale = 1) {
  const scale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;
  return width < (was ? ROW_FROM : COMPACT_BELOW) * scale;
}
