// Pins the sha256 of the full generateAll() dataset. The per-shop tenant split must not change a single generated value.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const g = require('./generate');

const EXPECTED = 'f8b1b64687597457e2f75bcb74f5f92d555f4a18e563e1fbc4cdf7e2e32b3005';

test('generateAll dataset hash is unchanged by the tenant layout', () => {
  const hash = crypto.createHash('sha256').update(JSON.stringify(g.generateAll({}))).digest('hex');
  assert.strictEqual(hash, EXPECTED);
});
