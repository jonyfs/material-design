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
