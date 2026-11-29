const test = require('node:test');
const assert = require('node:assert');
const {initNav, navReducer, currentRoute, canGoBack} = require('./nav-core');

const init = () => initNav(['home', 'orders', 'profile']);

test('starts on the first section with an empty stack', () => {
  const s = init();
  assert.strictEqual(s.section, 'home');
  assert.strictEqual(currentRoute(s), null);
  assert.strictEqual(canGoBack(s), false);
});

test('push and back operate on the active section only', () => {
  let s = navReducer(init(), {type: 'push', route: {screen: 'item', params: {id: 1}}});
  assert.deepStrictEqual(currentRoute(s), {screen: 'item', params: {id: 1}});
  assert.strictEqual(canGoBack(s), true);
  s = navReducer(s, {type: 'select', section: 'orders'});
  assert.strictEqual(currentRoute(s), null);
  s = navReducer(s, {type: 'select', section: 'home'});
  assert.deepStrictEqual(currentRoute(s).params, {id: 1}, 'stack is kept per section');
  s = navReducer(s, {type: 'back'});
  assert.strictEqual(currentRoute(s), null);
});

test('back on an empty stack is a no-op, same reference', () => {
  const s = init();
  assert.strictEqual(navReducer(s, {type: 'back'}), s);
});

test('selecting the active section again resets its stack (tab re-tap)', () => {
  let s = navReducer(init(), {type: 'push', route: {screen: 'item'}});
  s = navReducer(s, {type: 'select', section: 'home'});
  assert.strictEqual(currentRoute(s), null);
});

test('unknown section is ignored', () => {
  const s = init();
  assert.strictEqual(navReducer(s, {type: 'select', section: 'nope'}), s);
});

test('replace swaps the top route; reset clears the stack', () => {
  let s = navReducer(init(), {type: 'push', route: {screen: 'a'}});
  s = navReducer(s, {type: 'replace', route: {screen: 'b'}});
  assert.strictEqual(currentRoute(s).screen, 'b');
  assert.strictEqual(s.stacks.home.length, 1);
  s = navReducer(s, {type: 'reset'});
  assert.strictEqual(currentRoute(s), null);
});

test('initNav fails loudly on no sections or duplicate ids instead of returning a broken state', () => {
  assert.throws(() => initNav([]), /at least one section/);
  assert.throws(() => initNav(undefined), /at least one section/);
  assert.throws(() => initNav(['a', 'a']), /duplicate section id "a"/);
});

test('replace on an empty stack pushes; select of an unknown section is ignored; reset clears', () => {
  let s = navReducer(init(), {type: 'replace', route: {screen: 'x'}});
  assert.deepStrictEqual(currentRoute(s), {screen: 'x'});
  assert.strictEqual(navReducer(s, {type: 'select', section: 'nope'}), s);
  s = navReducer(s, {type: 'reset'});
  assert.strictEqual(canGoBack(s), false);
  assert.strictEqual(navReducer(s, {type: 'reset'}), s);
});
