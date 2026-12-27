const test = require('node:test');
const assert = require('node:assert');
const {validateShell, assertRegistered} = require('./validate');

const S = (id) => ({id, label: id, icon: 'home', screen: () => null});

test('valid sections pass', () => {
  assert.deepStrictEqual(validateShell([S('a'), S('b')], {}), []);
});
test('empty or non-array sections are reported', () => {
  assert.match(validateShell([], {})[0], /at least 1 section/);
  assert.match(validateShell(undefined, {})[0], /at least 1 section/);
});
test('a single section is usable: the shell draws it without a navigation', () => {
  assert.deepStrictEqual(validateShell([S('a')], {}), []);
});
test('more than 5 sections are reported', () => {
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map(S);
  assert.match(validateShell(six, {})[0], /at most 5/);
});
test('duplicate and empty ids are reported', () => {
  assert.match(validateShell([S('a'), S('a')], {}).join(' '), /duplicate section id "a"/);
  assert.match(validateShell([S(''), S('b')], {}).join(' '), /needs a non-empty id/);
});
test('a section without a screen component is reported', () => {
  assert.match(validateShell([{id: 'a', label: 'A', icon: 'x'}, S('b')], {}).join(' '), /section "a" has no screen/);
});
test('assertRegistered throws a clear error for an unknown route screen', () => {
  assert.throws(() => assertRegistered({screen: 'nope'}, {known: () => null}), /no screen registered for route "nope".*known/);
  assert.doesNotThrow(() => assertRegistered({screen: 'known'}, {known: () => null}));
  assert.throws(() => assertRegistered(undefined, {}), /route needs a screen/);
});
