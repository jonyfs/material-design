/* Pure cart, filter and order-stage logic for Fork & Go. No dependencies, so node:test can run it. */
const cents = (n) => Math.round(n * 100) / 100;
const PROMOS = {WELCOME10: 0.1};
const TAX = 0.08;

function lineKey(id, options) { return `${id}|${[...options].sort().join(',')}`; }

/** Adds one unit; identical item and options merge into one line. Returns a new array. */
function addLine(cart, item, options = []) {
  const key = lineKey(item.id, options);
  if (cart.some((l) => l.key === key)) return cart.map((l) => (l.key === key ? {...l, qty: l.qty + 1} : l));
  return [...cart, {key, id: item.id, name: item.name, price: item.price, options: [...options], qty: 1}];
}

function setQty(cart, key, qty) {
  return cart.flatMap((l) => (l.key !== key ? [l] : qty > 0 ? [{...l, qty}] : []));
}

function totals(cart, {mode = 'delivery', fee = 0, tipPct = 0, promo = ''} = {}) {
  const subtotal = cents(cart.reduce((s, l) => s + l.price * l.qty, 0));
  if (!cart.length) return {subtotal: 0, discount: 0, fee: 0, tax: 0, tip: 0, total: 0};
  const rate = PROMOS[String(promo).toUpperCase()] || 0;
  const discount = cents(subtotal * rate);
  const net = subtotal - discount;
  const f = mode === 'delivery' ? fee : 0;
  const tax = cents(net * TAX);
  const tip = cents(net * tipPct / 100);
  return {subtotal, discount, fee: f, tax, tip, total: cents(net + f + tax + tip)};
}

function filterPlaces(places, {query = '', cuisines = [], veg = false, maxMinutes = Infinity} = {}) {
  const q = query.trim().toLowerCase();
  return places.filter((p) => (!q || p.name.toLowerCase().includes(q) || p.cuisine.toLowerCase().includes(q))
    && (!cuisines.length || cuisines.includes(p.cuisine)) && (!veg || p.veg) && p.minutes <= maxMinutes);
}

/** Applies a promo code. An invalid or empty input never clears a code that is already applied. */
function applyPromo(current, input) {
  const code = String(input).trim().toUpperCase();
  if (!code) return {code: current, ok: false, message: 'Enter a code first.'};
  if (!PROMOS[code]) return {code: current, ok: false, message: 'That code is not valid. Check it and try again.'};
  return {code, ok: true, message: `${code} applied: ${Math.round(PROMOS[code] * 100)}% off`};
}

function nextStage(stage, count) { return Math.min(stage + 1, count - 1); }

module.exports = {addLine, setQty, totals, filterPlaces, nextStage, applyPromo, PROMOS};
