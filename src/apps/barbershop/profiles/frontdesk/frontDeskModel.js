// Front desk view model: checkout totals, payment lines, the wait estimate and client search. Pure functions, integer cents.

const TENDERS = ['cash', 'card', 'instant'];

/** Checkout of one visit: the item snapshots summed, the tip as basis points of that subtotal (1500 = 15%). */
function checkoutFor(items, tipBps) {
  const subtotalCents = items.reduce((a, i) => a + i.priceCentsSnapshot, 0);
  const tipCents = Math.round((subtotalCents * tipBps) / 10000);
  return {subtotalCents, tipCents, totalCents: subtotalCents + tipCents};
}

/** Payment lines for an amount: one tender, or a split of two tenders whose cents sum to the amount exactly. */
function splitLines(totalCents, method) {
  if (method === 'split') {
    const card = Math.floor(totalCents / 2);
    return [{method: 'card', cents: card}, {method: 'cash', cents: totalCents - card}];
  }
  return [{method, cents: totalCents}];
}

/** True when the lines are usable: every tender known, every part a non-negative integer, and the parts sum to the total. */
function linesValid(totalCents, lines) {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0 || !Array.isArray(lines) || lines.length === 0) return false;
  if (lines.some((l) => !TENDERS.includes(l.method) || !Number.isSafeInteger(l.cents) || l.cents < 0)) return false;
  return lines.reduce((a, l) => a + l.cents, 0) === totalCents;
}

/** Estimated minutes before a new walk-in is called: the people ahead, each taking the average cut, shared by the barbers. */
function waitEstimateMin(waitingAhead, avgMin, barbers) {
  if (waitingAhead <= 0) return 0;
  return Math.ceil((waitingAhead * avgMin) / Math.max(1, barbers));
}

/** Clients whose full name contains the query, case-insensitive. An empty query finds nothing; at most 50 rows. */
function searchClients(customers, query) {
  const q = String(query).trim().toLowerCase();
  if (q.length === 0) return [];
  return customers.filter((c) => `${c.firstName} ${c.lastName}`.toLowerCase().includes(q)).slice(0, 50);
}

/** Visits on the floor by effective status (session override first): still to arrive, in the chair, finished. Each list in start order. */
function floorGroups(visits, state, nowMs) {
  const barber = require('../barber/session');
  const byStart = (a, b) => a.startMs - b.startMs;
  const arriving = [];
  const inChair = [];
  const finished = [];
  for (const v of visits) {
    const status = barber.statusOf(state, v);
    if (status === 'in_service') inChair.push(v);
    else if ((status === 'proposed' || status === 'confirmed') && v.endMs > nowMs) arriving.push(v);
    else finished.push(v);
  }
  return {arriving: arriving.sort(byStart), inChair: inChair.sort(byStart), finished: finished.sort(byStart)};
}

module.exports = {checkoutFor, splitLines, linesValid, waitEstimateMin, searchClients, floorGroups};
