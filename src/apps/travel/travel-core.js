/* Pure travel logic for "Trip Loom". Money is integer cents; dates are ISO day strings handled with UTC math (no DST drift). */

const DAY = 86400000;
const toMs = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(String(iso)) ? Date.parse(`${iso}T00:00:00Z`) : NaN);

/** Whole nights between two ISO days; 0 when invalid or not after the start. */
function nights(start, end) {
  const d = Math.round((toMs(end) - toMs(start)) / DAY);
  return Number.isFinite(d) && d > 0 ? d : 0;
}

function addDays(iso, n) {
  return new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10);
}

/** Stay total: nights x rooms x nightly, tax (basis points) on that base, plus a flat fee per night per room. */
function stayPrice({nightly, nights: n, rooms, taxBp, feePerNight}) {
  if (!(n > 0) || !(rooms > 0)) return 0;
  const base = nightly * n * rooms;
  return base + Math.round((base * taxBp) / 10000) + feePerNight * n * rooms;
}

/** Percent refunded when cancelling `daysUntil` days before check-in: 7 or more days 100, 3 to 6 days 50, otherwise 0. */
function cancelPct(daysUntil) {
  return daysUntil >= 7 ? 100 : daysUntil >= 3 ? 50 : 0;
}

/** Refund per paid part. Each part is floored, and the rounding remainder goes to the last part, so the total is exact and never above what was paid. */
function refundParts(parts, pct) {
  if (!parts.length) return [];
  const p = Math.min(100, Math.max(0, pct));
  const total = parts.reduce((a, b) => a + b, 0);
  const target = Math.round((total * p) / 100);
  const out = parts.map((v) => Math.floor((v * p) / 100));
  const rest = target - out.reduce((a, b) => a + b, 0);
  out[out.length - 1] = Math.min(parts[parts.length - 1], out[out.length - 1] + rest);
  return out;
}

/** Convert cents with a fixed-point rate (rate x 1,000,000). Null for negative or non finite input. */
function convert(cents, rateMicro) {
  if (!Number.isFinite(cents) || cents < 0 || !Number.isFinite(rateMicro) || rateMicro < 0) return null;
  return Math.round((cents * rateMicro) / 1000000);
}

function parseAmount(text) {
  const t = String(text ?? '').replace(/[$€,\s]/g, '');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return NaN;
  const c = Math.round(Number(t) * 100);
  return c > 0 ? c : NaN;
}

function validateTrip({name, dest, start, end, travellers}) {
  const e = {};
  if (String(name ?? '').trim().length < 2) e.name = 'Name the trip';
  if (!dest) e.dest = 'Choose a destination';
  if (!Number.isFinite(toMs(start))) e.start = 'Choose a start date';
  if (!Number.isFinite(toMs(end)) || nights(start, end) < 1) e.end = 'The end date must be after the start date';
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 9) e.travellers = 'Choose 1 to 9 travellers';
  return e;
}

function points(cents) { return Math.max(0, Math.floor(cents / 100)); }
function formatMinutes(m) {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}
function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

module.exports = {nights, addDays, stayPrice, cancelPct, refundParts, convert, parseAmount, validateTrip, points, formatMinutes, plural};
