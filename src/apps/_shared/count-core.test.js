const test = require('node:test');
const assert = require('node:assert');
const {countLabel} = require('./count-core');

test('countLabel uses the singular for exactly 1 and the plural for everything else', () => {
  assert.equal(countLabel(0, 'deal'), '0 deals');
  assert.equal(countLabel(1, 'deal'), '1 deal');
  assert.equal(countLabel(2, 'deal'), '2 deals');
  assert.equal(countLabel(1.5, 'hour'), '1.5 hours');
  // The nouns the per-app helpers were tested with before they were merged here.
  for (const noun of ['home', 'order', 'role', 'night']) {
    assert.equal(countLabel(1, noun), `1 ${noun}`);
    assert.equal(countLabel(0, noun), `0 ${noun}s`);
  }
});

test('countLabel takes an irregular plural', () => {
  assert.equal(countLabel(0, 'person', 'people'), '0 people');
  assert.equal(countLabel(1, 'person', 'people'), '1 person');
  assert.equal(countLabel(2, 'person', 'people'), '2 people');
  assert.equal(countLabel(1, 'category', 'categories'), '1 category');
});

test('countLabel can carry the verb, so it agrees too', () => {
  assert.equal(countLabel(1, 'shipment needs', 'shipments need'), '1 shipment needs');
  assert.equal(countLabel(3, 'shipment needs', 'shipments need'), '3 shipments need');
});

test('countLabel prints the number as it is, without grouping', () => {
  assert.equal(countLabel(12345, 'unit'), '12345 units');
});
