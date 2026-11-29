const test = require('node:test');
const assert = require('node:assert');
const {createStore} = require('./store-core');

test('getState, setState (partial and updater) and subscribe', () => {
  const s = createStore({cart: [], n: 0});
  const seen = [];
  const off = s.subscribe(() => seen.push(s.getState().n));
  s.setState({n: 1});
  s.setState((p) => ({n: p.n + 1}));
  assert.deepStrictEqual(s.getState(), {cart: [], n: 2});
  off();
  s.setState({n: 9});
  assert.deepStrictEqual(seen, [1, 2]);
});

test('no-op updates keep the same state reference and do not notify', () => {
  const s = createStore({n: 1});
  let calls = 0;
  s.subscribe(() => calls++);
  const before = s.getState();
  s.setState({n: 1});
  assert.strictEqual(s.getState(), before);
  assert.strictEqual(calls, 0);
});

test('reset restores a fresh copy of the initial state', () => {
  const s = createStore({n: 1});
  s.setState({n: 5});
  s.reset();
  assert.strictEqual(s.getState().n, 1);
});
