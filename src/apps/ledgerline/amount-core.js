/* Parsing and checking of typed money amounts. Pure, covered by amount-core.test.js. */
const money = (cents) => `$${Math.floor(cents / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${String(Math.round(cents) % 100).padStart(2, '0')}`;

/** "12.50" becomes 1250 cents. Anything that is not a finite, capped amount with at most two decimals gives null. */
function parseCents(text, max = 1e10) {
  const t = String(text).trim().replace(/^\$/, '').replace(/,/g, '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(t)) return null;
  const c = Math.round(Number(t) * 100);
  return Number.isSafeInteger(c) && c <= max ? c : null;
}

/** What is wrong with a typed amount, or null when it is fine. A number that parses but is above the cap says it is too large. */
function amountError(text, max = 1e10) {
  const t = String(text).trim().replace(/^\$/, '').replace(/,/g, '');
  if (/^\d+(\.\d+)?$/.test(t) && Number(t) * 100 > max) return `Amount is too large: the limit is ${money(max)}.`;
  const c = parseCents(text, max);
  return c === null || c === 0 ? 'Enter an amount like 250.00.' : null;
}

module.exports = {parseCents, amountError};
