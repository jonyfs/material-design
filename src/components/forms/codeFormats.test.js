import test from 'node:test';
import assert from 'node:assert/strict';
import CF from './codeFormats.js';

test('every format has a label and a hint that says what to do', () => {
  for (const [key, f] of Object.entries(CF.FORMATS)) {
    assert.ok(f.label, key + ' has a label');
    assert.ok(f.hint && f.hint.length > 8, key + ' has a hint');
    assert.doesNotMatch(f.hint, /\ba issuable\b/, key + ' hint has a typo');
  }
});

test('every example shown in the supporting line passes its own validator', () => {
  for (const [key, f] of Object.entries(CF.FORMATS)) {
    if (!f.example) continue;
    assert.equal(CF.validate(key, f.example), true, key + ' example "' + f.example + '" must be valid');
  }
});

test('formatting an example is a fixed point', () => {
  for (const [key, f] of Object.entries(CF.FORMATS)) {
    if (!f.example) continue;
    assert.equal(CF.format(key, f.example), f.example, key);
  }
});

test('non-Brazilian formats carry English hints', () => {
  for (const key of ['iban', 'card', 'imei', 'isbn', 'gtin', 'zipUS', 'ssnUS', 'postcodeUK']) {
    assert.doesNotMatch(CF.FORMATS[key].hint, /[áéíóúãõç]/i, key);
  }
});
