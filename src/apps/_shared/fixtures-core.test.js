const test = require('node:test');
const assert = require('node:assert');
const f = require('./fixtures-core');

test('rng is deterministic per seed and differs across seeds', () => {
  const a = f.rng('x'), b = f.rng('x'), c = f.rng('y');
  const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
  assert.deepStrictEqual(sa, sb);
  assert.notDeepStrictEqual(sa, sc);
  sa.forEach((n) => assert.ok(n >= 0 && n < 1));
});

test('person is deterministic and uses reserved example domains', () => {
  const p1 = f.person('seed-1'), p2 = f.person('seed-1');
  assert.deepStrictEqual(p1, p2);
  assert.match(p1.name, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
  assert.match(p1.email, /@example\.(com|org|net)$/);
  assert.match(p1.initials, /^[A-Z]{2}$/);
});

test('people(n, seed) returns n unique ids and is repeatable', () => {
  const list = f.people(12, 'team');
  assert.strictEqual(list.length, 12);
  assert.strictEqual(new Set(list.map((p) => p.id)).size, 12);
  assert.deepStrictEqual(list, f.people(12, 'team'));
});

test('amount stays in range with cent precision; money formats with grouping', () => {
  const r = f.rng('m');
  for (let i = 0; i < 50; i++) {
    const v = f.amount(r, 5, 500);
    assert.ok(v >= 5 && v <= 500);
    assert.ok(Math.abs(v * 100 - Math.round(v * 100)) < 1e-6);
  }
  assert.strictEqual(f.money(1234.5), '$1,234.50');
  assert.strictEqual(f.money(-20), '-$20.00');
});

test('dates are relative to the fixed anchor, never to the clock', () => {
  assert.strictEqual(f.ANCHOR.toISOString(), '2026-06-15T09:00:00.000Z');
  assert.strictEqual(f.daysFromAnchor(0).toISOString(), '2026-06-15T09:00:00.000Z');
  assert.strictEqual(f.daysFromAnchor(-3).toISOString(), '2026-06-12T09:00:00.000Z');
  assert.strictEqual(f.formatDay(f.daysFromAnchor(1)), 'Tue, Jun 16');
  assert.strictEqual(f.relativeDay(f.daysFromAnchor(0)), 'Today');
  assert.strictEqual(f.relativeDay(f.daysFromAnchor(-1)), 'Yesterday');
  assert.strictEqual(f.relativeDay(f.daysFromAnchor(-5)), '5 days ago');
});

test('company and address are deterministic', () => {
  assert.deepStrictEqual(f.company('c1'), f.company('c1'));
  assert.match(f.address('a1').line, /^\d+ [A-Z]/);
  assert.strictEqual(f.pick(f.rng('p'), ['a']), 'a');
});

test('tonePair is stable and maps to a Material container role', () => {
  assert.deepStrictEqual(f.tonePair('Ana Lima'), f.tonePair('Ana Lima'));
  assert.ok(['primary', 'secondary', 'tertiary'].includes(f.tonePair('Ana Lima').role));
});

test('people(n) gives distinct names too, for any seed, up to the size of the name pool', () => {
  for (const seed of ['a', 'b', 'c', 'team', 'lumen-contacts', 'x1', 'x2', 'x3', 'x4', 'x5']) {
    const list = f.people(60, seed);
    assert.strictEqual(new Set(list.map((p) => p.name)).size, 60, `names repeat for seed ${seed}`);
    assert.strictEqual(new Set(list.map((p) => p.id)).size, 60);
  }
});
