const test = require('node:test');
const assert = require('node:assert');
const {createStore} = require('./store-core');
const {shallowEqual, makeSnapshotGetter} = require('./select-core');

test('shallowEqual compares objects and arrays one level deep', () => {
  assert.ok(shallowEqual({a: 1, b: 'x'}, {a: 1, b: 'x'}));
  assert.ok(shallowEqual([1, 2], [1, 2]));
  assert.ok(!shallowEqual([1, 2], [1, 3]));
  assert.ok(!shallowEqual({a: 1}, {a: 1, b: 2}));
  assert.ok(!shallowEqual([1], {0: 1}));
  assert.ok(shallowEqual(NaN, NaN));
});

test('a selector returning a fresh array keeps one reference while the data is unchanged', () => {
  const st = createStore({items: [1, 2], other: 0});
  const get = makeSnapshotGetter(st, (s) => s.items.map((x) => x * 2));
  const first = get();
  assert.strictEqual(get(), first);
  st.setState({other: 1});
  assert.strictEqual(get(), first, 'unrelated change must not give a new reference');
  st.setState({items: [1, 3]});
  assert.notStrictEqual(get(), first);
  assert.deepStrictEqual(get(), [2, 6]);
});

test('React contract: getSnapshot called twice with no change must return the same value (Object.is)', () => {
  const st = createStore({n: 1});
  const naive = () => ({n: st.getState().n});
  assert.ok(!Object.is(naive(), naive()), 'a naive fresh-object selector breaks the contract: React loops or throws');
  const get = makeSnapshotGetter(st, (s) => ({n: s.n}));
  assert.ok(Object.is(get(), get()));
});
