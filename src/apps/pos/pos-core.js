/* Pure point-of-sale logic for "Table Top". Money is integer cents everywhere; format only for display. */

function formatCents(c) {
  const abs = Math.abs(Math.round(c));
  const dollars = Math.floor(abs / 100).toLocaleString('en-US');
  return `${c < 0 ? '-' : ''}$${dollars}.${String(abs % 100).padStart(2, '0')}`;
}

/** Cents from text like "12.5" or "$1,200"; NaN unless it is a positive amount below 1,000,000 dollars with at most two decimals. */
function parseCents(text) {
  const t = String(text ?? '').replace(/[$,\s]/g, '');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return NaN;
  const c = Math.round(Number(t) * 100);
  return c > 0 ? c : NaN;
}

/** Set an item's quantity: 0 or less removes it, more than 99 is capped, NaN changes nothing. */
function setQty(lines, itemId, qty) {
  if (!Number.isFinite(qty)) return lines;
  const q = Math.min(99, Math.floor(qty));
  const rest = lines.filter((l) => l.itemId !== itemId);
  if (q <= 0) return rest;
  return lines.some((l) => l.itemId === itemId) ? lines.map((l) => (l.itemId === itemId ? {...l, qty: q} : l)) : [...rest, {itemId, qty: q}];
}

function subtotal(lines, menu) {
  return lines.reduce((s, l) => s + (menu.find((m) => m.id === l.itemId)?.price ?? 0) * l.qty, 0);
}

const pct = (v) => Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0));
function discountCents(sub, p) { return Math.round((sub * pct(p)) / 100); }
function taxCents(taxable, bp) { return Math.round((taxable * bp) / 10000); }
function tipCents(base, p) { return Math.round((base * pct(p)) / 100); }

/** Tax and tip are charged on the discounted subtotal. All values are integer cents. */
function totals({lines, menu, discountPct = 0, tipPct = 0, taxBp = 0}) {
  const sub = subtotal(lines, menu);
  const discount = discountCents(sub, discountPct);
  const base = sub - discount;
  const tax = taxCents(base, taxBp);
  const tip = tipCents(base, tipPct);
  return {subtotal: sub, discount, tax, tip, total: base + tax + tip};
}

/** Equal shares for n guests; the rounding remainder goes to the last share so the sum is exact. */
function splitBill(total, n) {
  if (!Number.isInteger(n) || n < 1) return [];
  const base = Math.floor(total / n);
  return Array.from({length: n}, (_, i) => (i === n - 1 ? total - base * (n - 1) : base));
}

/** free | ordering | cooking | ready | dining, from the table's current order (paid and void orders free the table). */
function tableState(order) {
  if (!order || order.status !== 'open') return 'free';
  if (order.kitchen === 'cooking') return 'cooking';
  if (order.kitchen === 'ready') return 'ready';
  if (order.kitchen === 'served') return 'dining';
  return 'ordering';
}

const mins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
/** Open hours per week from BusinessHoursEditor value; intervals that end before they start count as zero. */
function weeklyHours(days) {
  const total = days.filter((d) => d.open).reduce((s, d) => s + d.intervals.reduce((a, i) => a + Math.max(0, mins(i.end) - mins(i.start) || 0), 0), 0);
  return Math.round((total / 60) * 10) / 10;
}

/** Hourly series cut at the demo hour: nothing after "now" is reported. */
function cutAtHour(series, hour) { return series.slice(0, Math.max(0, hour + 1)); }
function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

/** Put a removed line back at its old position; null when the item was added again meanwhile (Undo must not duplicate or overwrite). */
function restoreLine(lines, {line, index}) {
  if (lines.some((l) => l.itemId === line.itemId)) return null;
  const next = [...lines];
  next.splice(Math.min(Math.max(0, index), next.length), 0, line);
  return next;
}

/** Reopen a voided order, only if it is still void and no other open order took its table. Null otherwise. */
function reopenVoid(orders, id) {
  const o = orders.find((x) => x.id === id);
  if (!o || o.status !== 'void' || orders.some((x) => x.id !== id && x.tableId === o.tableId && x.status === 'open')) return null;
  return orders.map((x) => (x.id === id ? {...x, status: 'open'} : x));
}

/** One toast slot per screen: the newest action replaces the older toast, and with it its Undo. */
function replaceToast(_old, next) { return next; }

module.exports = {restoreLine, reopenVoid, replaceToast, formatCents, parseCents, setQty, subtotal, discountCents, taxCents, tipCents, totals, splitBill, tableState, weeklyHours, cutAtHour, plural};
