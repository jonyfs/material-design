const test = require('node:test');
const assert = require('node:assert');
const {parseCents, amountError} = require('./amount-core');

test('parseCents accepts plain amounts and rejects everything else', () => {
  assert.strictEqual(parseCents('12.50'), 1250);
  assert.strictEqual(parseCents('$1,000'), 100000);
  for (const bad of ['', 'abc', '1e999', 'Infinity', 'NaN', '-5', '1.234', '12.5.1', '99999999999999']) assert.strictEqual(parseCents(bad), null, bad);
});

test('amountError names the problem: too large, zero or malformed', () => {
  assert.strictEqual(amountError('250.00'), null);
  assert.match(amountError('100000000.01'), /too large/i);
  assert.match(amountError('999999999999'), /too large/i);
  assert.match(amountError('0'), /Enter an amount/);
  assert.match(amountError('abc'), /Enter an amount/);
  assert.match(amountError('1e999'), /Enter an amount/);
  assert.strictEqual(amountError('100000000.00'), null, 'exactly the cap is fine');
});
