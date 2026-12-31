const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

/**
 * Source-level guard, because no behavioural test can tell the guard apart: a second accept from a stale handler
 * rebuilds the same booking (same id, same seq, same toast), so the DOM ends in the same state with or without it.
 * The OfferSheet accept must claim the live offer before it reads availability or writes anything.
 */
const VISITS = path.join(__dirname, 'Visits.tsx');

test('OfferSheet accept claims the live offer before it checks or books anything', () => {
  const src = fs.readFileSync(VISITS, 'utf8');
  const start = src.indexOf('const accept = () => {');
  assert.ok(start >= 0, 'accept handler not found in Visits.tsx');
  const end = src.indexOf('\n  };', start);
  assert.ok(end > start, 'end of accept handler not found');
  // Match only live code: a commented-out guard must not satisfy the test.
  const body = src.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const claim = body.indexOf('if (!ui.claimOffer(() => store.getState().offer, o)) return;');
  assert.ok(claim >= 0, 'accept must return early unless ui.claimOffer(() => store.getState().offer, o) holds');
  for (const write of ['ui.slotsFor(', 'ui.confirmCheck(', 'set(']) {
    const at = body.indexOf(write);
    assert.ok(at < 0 || at > claim, `${write} runs before the claim in accept`);
  }
});

test('OfferSheet accept books from the live store, not from the render snapshot', () => {
  const src = fs.readFileSync(VISITS, 'utf8');
  const start = src.indexOf('const accept = () => {');
  const body = src.slice(start, src.indexOf('\n  };', start)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  /* `o` is the offer being accepted; every other read of state must come from `store.getState()`. */
  assert.doesNotMatch(body, /\bst\./, 'accept still reads the render snapshot `st`');
});
