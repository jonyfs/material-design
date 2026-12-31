/* Pure pricing and ticket helpers for Gate Pass (demo data only). */
const round2 = (n) => Math.round(n * 100) / 100;
const PROMOS = {EARLY10: 10, FRIENDS15: 15};
const MAX_PER_ORDER = 6;

/** Subtotal, promo discount, service fee (10 percent of the discounted subtotal, max 15) and total. */
function quote(tiers, cart, promo) {
  let subtotal = 0;
  let count = 0;
  for (const t of tiers) { const q = cart[t.id] || 0; subtotal += q * t.price; count += q; }
  if (!subtotal) return {subtotal: 0, fee: 0, discount: 0, total: 0, count: 0};
  const discount = promo ? round2(subtotal * promo.pct / 100) : 0;
  const net = subtotal - discount;
  const fee = round2(Math.min(15, net * 0.1));
  return {subtotal, fee, discount, total: round2(net + fee), count};
}

function applyPromo(code) {
  const c = String(code || '').trim().toUpperCase();
  return PROMOS[c] ? {code: c, pct: PROMOS[c]} : null;
}

function canAdd(tiers, cart, id) {
  const t = tiers.find((x) => x.id === id);
  if (!t) return false;
  const total = tiers.reduce((a, x) => a + (cart[x.id] || 0), 0);
  return (cart[id] || 0) < t.left && total < MAX_PER_ORDER;
}

function ticketCode(eventId, n) {
  let h = 2166136261;
  for (const c of `${eventId}:${n}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36).toUpperCase().padStart(8, '0').slice(-8);
}

function filterEvents(events, text, cat) {
  const q = String(text || '').trim().toLowerCase();
  return events.filter((e) => (!cat || e.cat === cat) && (!q || e.title.toLowerCase().includes(q)));
}

module.exports = {quote, applyPromo, canAdd, ticketCode, filterEvents, MAX_PER_ORDER};

/** Splits what was paid across tickets in proportion to their prices; the last ticket takes the rounding remainder so the shares add up exactly. */
function splitTotal(prices, total) {
  const sum = prices.reduce((a, b) => a + b, 0);
  let given = 0;
  return prices.map((p, i) => {
    const share = i === prices.length - 1 ? Math.round((total - given) * 100) / 100 : Math.floor((sum ? total * p / sum : 0) * 100 + 1e-6) / 100;
    given = Math.round((given + share) * 100) / 100;
    return share;
  });
}
module.exports.splitTotal = splitTotal;
