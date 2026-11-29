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

test('every label and hint is English: no accented Portuguese text', () => {
  for (const [key, f] of Object.entries(CF.FORMATS)) {
    assert.doesNotMatch(f.label + ' ' + f.hint, /[\u00C0-\u00FF]/, key);
    assert.doesNotMatch(f.hint, /\b(inválid|precisa|dígitos|número)\w*/i, key);
  }
});

test('UK postcode formatting is stable while typing: the space appears only once the inward code is complete', () => {
  const full = 'SW1A1AA';
  for (let n = 1; n <= full.length; n++) {
    const out = CF.format('postcodeUK', full.slice(0, n));
    assert.equal(out.replace(' ', ''), full.slice(0, n), 'characters never move: ' + out);
    if (n < full.length) assert.ok(!out.includes(' '), 'no space before the code is complete: "' + out + '"');
  }
  assert.equal(CF.format('postcodeUK', 'sw1a1aa'), 'SW1A 1AA');
  assert.equal(CF.format('postcodeUK', 'M11AE'), 'M1 1AE');
  assert.equal(CF.format('postcodeUK', 'EC1A1BB'), 'EC1A 1BB');
  assert.equal(CF.format('postcodeUK', 'SW1A 1AA'), 'SW1A 1AA');
});
