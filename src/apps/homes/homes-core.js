/* Pure logic for "Home Finder": mortgage maths in integer cents, listing filters and tour slots. */

const MAX_CENTS = 1e11; // 1 billion dollars

function validTerms(rate, years) {
  return Number.isFinite(rate) && rate >= 0 && rate <= 100 && Number.isFinite(years) && years > 0 && years <= 100;
}

/** Fixed monthly payment in cents, or null for an invalid rate, term or principal. 0% splits the loan evenly. */
function monthlyPayment(principal, ratePct, years) {
  if (!Number.isFinite(principal) || principal < 0 || !validTerms(ratePct, years)) return null;
  if (principal === 0) return 0;
  const n = Math.round(years * 12);
  const r = ratePct / 100 / 12;
  if (r === 0) return Math.round(principal / n);
  return Math.round((principal * r) / (1 - Math.pow(1 + r, -n)));
}

/** Month by month schedule. The last payment is adjusted so the balance ends at exactly zero. */
function amortize(principal, ratePct, years) {
  const payment = monthlyPayment(principal, ratePct, years);
  if (payment === null) return null;
  const n = Math.round(years * 12);
  const r = ratePct / 100 / 12;
  if (principal === 0) return {payment: 0, totalPaid: 0, totalInterest: 0, schedule: []};
  let balance = principal;
  let totalPaid = 0;
  const schedule = [];
  for (let m = 1; m <= n; m++) {
    const interest = Math.round(balance * r);
    const last = m === n;
    const pay = last ? balance + interest : Math.min(payment, balance + interest);
    const part = pay - interest;
    balance -= part;
    totalPaid += pay;
    schedule.push({month: m, payment: pay, interest, principal: part, balance});
    if (balance <= 0) break;
  }
  return {payment, totalPaid, totalInterest: totalPaid - principal, schedule};
}

/** Remaining balance after `months` payments (0 at or past the end of the term). */
function balanceAfter(principal, ratePct, years, months) {
  const a = amortize(principal, ratePct, years);
  if (!a) return null;
  if (months <= 0) return principal;
  if (months >= a.schedule.length) return 0;
  return a.schedule[months - 1].balance;
}

const clampPct = (p) => Math.min(100, Math.max(0, Number.isFinite(p) ? p : 0));
function downPayment(price, pct) { return Math.round((price * clampPct(pct)) / 100); }
function loanAmount(price, pct) { return price - downPayment(price, pct); }

/** Whole cents from "450,000" or "$1,250.50"; NaN for anything not finite, positive, with at most two decimals, or above $1 billion. */
function parseDollars(text) {
  const t = String(text ?? '').replace(/[$,\s]/g, '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(t)) return NaN;
  const c = Math.round(Number(t) * 100);
  return c > 0 && c <= MAX_CENTS ? c : NaN;
}

function formatMoney(cents) { return `$${Math.round(cents / 100).toLocaleString('en-US')}`; }
function pricePerSqft(cents, sqft) { return sqft > 0 ? Math.round(cents / 100 / sqft) : 0; }

function filterListings(list, {type, price, minBeds = 0, features = []} = {}) {
  return list.filter((l) =>
    (!type || l.type === type) && (!price || (l.price >= price[0] && l.price <= price[1])) && l.beds >= minBeds && features.every((f) => l.features.includes(f)));
}

function sortListings(list, key) {
  const [field, dir] = String(key).split('-');
  const sign = dir === 'desc' ? -1 : 1;
  return list.map((l, i) => [l, i]).sort(([a, i], [b, j]) => ((a[field] - b[field]) * sign) || i - j).map(([l]) => l);
}

function tourConflict(tours, slot, ignoreId) {
  return tours.some((t) => t.id !== ignoreId && t.day === slot.day && t.start < slot.start + slot.minutes && slot.start < t.start + t.minutes);
}

function formatMinutes(m) {
  const t = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

module.exports = {monthlyPayment, amortize, balanceAfter, downPayment, loanAmount, parseDollars, formatMoney, pricePerSqft, filterListings, sortListings, tourConflict, formatMinutes, plural};
