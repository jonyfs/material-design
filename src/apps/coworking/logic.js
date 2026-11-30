/* Pure booking helpers for Desk Hub (demo data only). Times are decimal hours (9.5 = 9:30). */

function overlaps(a, b) { return a.start < b.end && b.start < a.end; }

function isFree(bookings, space, day, start, end) {
  return !bookings.some((b) => b.space === space && b.day === day && b.status !== 'cancelled' && overlaps(b, {start, end}));
}

/** Hourly rate, capped at the day rate; members pay 80 percent. */
function cost(space, start, end, member) {
  const raw = Math.min((end - start) * space.rate, space.dayRate);
  return Math.round(raw * (member ? 0.8 : 1) * 100) / 100;
}

/** 24 hour clock text for a decimal hour: 17.5 gives 17:30, 9.0833 gives 9:05. */
const fmt = (h) => { const total = Math.round(h * 60); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`; };
function validateBooking({start, end}, hours) {
  if (end <= start) return 'End time must be after the start';
  if (end - start < 1) return 'Book at least 1 hour';
  if (end - start > 8) return 'Book at most 8 hours';
  if (!hours || start < hours.open || end > hours.close) return hours ? `Outside opening hours (${fmt(hours.open)} to ${fmt(hours.close)})` : 'The space is closed that day';
  return null;
}

/** Start hours of one hour slots that fit before closing and do not overlap an active booking. */
function freeSlots(bookings, space, day, hours) {
  const out = [];
  for (let h = hours.open; h + 1 <= hours.close; h++) if (isFree(bookings, space, day, h, h + 1)) out.push(h);
  return out;
}

/** Seven days, Monday first, as the BusinessHoursEditor expects. */
function defaultHours() {
  return Array.from({length: 7}, (_, i) => ({open: i < 5, intervals: i < 5 ? [{start: '08:00', end: '20:00'}] : []}));
}

const toH = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
/** Opening window for a YYYY-MM-DD date from the editor value (Monday first), or null when closed. */
function openOn(hours, day) {
  const dow = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  const d = hours[dow];
  if (!d || !d.open || !d.intervals.length) return null;
  return {open: toH(d.intervals[0].start), close: toH(d.intervals[d.intervals.length - 1].end)};
}

module.exports = {clock: fmt, overlaps, isFree, cost, validateBooking, freeSlots, defaultHours, openOn};
