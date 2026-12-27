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

const {syncNav, sameRoute} = require('./nav-core');
const m = (n) => ({screen: 'mail', params: {n}, title: `Mail ${n}`});
const ids = ['inbox', 'sent'];
const at = (stack, extra) => ({section: 'inbox', stacks: {inbox: stack, sent: []}, ...extra});

test('sameRoute compares screen, params and title by value', () => {
  assert.ok(sameRoute(m(1), m(1)));
  assert.ok(sameRoute(null, null));
  assert.ok(sameRoute({screen: 'a', params: {d: new Date(5), f: () => 1}}, {screen: 'a', params: {d: new Date(5), f: () => 1}}));
  assert.ok(!sameRoute(m(1), m(2)));
  assert.ok(!sameRoute(m(1), null));
  assert.ok(!sameRoute(m(1), {...m(1), title: 'Other'}));
  assert.ok(!sameRoute({screen: 'a', params: {d: new Date(5)}}, {screen: 'a', params: {d: new Date(6)}}));
});
test('syncNav keeps the state object when nothing differs', () => {
  const s = at([m(1)]);
  assert.strictEqual(syncNav(s, {ids}), s);
  assert.strictEqual(syncNav(s, {ids, section: 'inbox', route: m(1)}), s);
});
test('syncNav follows a controlled section, and falls back to the first for an unknown one', () => {
  assert.strictEqual(syncNav(at([]), {ids, section: 'sent'}).section, 'sent');
  assert.strictEqual(syncNav(at([]), {ids, section: 'nope'}).section, 'inbox');
});
test('syncNav survives sections that appear and disappear', () => {
  const s = syncNav(at([]), {ids: ['sent', 'new']});
  assert.strictEqual(s.section, 'sent');
  assert.deepStrictEqual(s.stacks.new, []);
});
test('syncNav makes the controlled route the top of the stack', () => {
  assert.deepStrictEqual(syncNav(at([]), {ids, route: m(1)}).stacks.inbox, [m(1)]);
  assert.deepStrictEqual(syncNav(at([m(1)]), {ids, route: m(2)}).stacks.inbox, [m(1), m(2)]);
  assert.deepStrictEqual(syncNav(at([m(1), m(2)]), {ids, route: m(1)}).stacks.inbox, [m(1)]);
  assert.deepStrictEqual(syncNav(at([m(1), m(2)]), {ids, route: null}).stacks.inbox, []);
});
test('syncNav applies the push or replace the shell asked for', () => {
  const push = at([m(1), m(2)], {pending: {type: 'push', route: m(1)}});
  assert.strictEqual(syncNav(push, {ids, route: m(2)}), push, 'not taken yet: nothing moves');
  const again = at([m(1), m(2)], {pending: {type: 'push', route: m(1)}});
  again.stacks.inbox = [m(1), m(2), m(3)];
  const pushed = syncNav(again, {ids, route: m(1)});
  assert.deepStrictEqual(pushed.stacks.inbox, [m(1), m(2), m(3), m(1)]);
  assert.strictEqual(pushed.pending, undefined);
  const replaced = syncNav(at([m(1), m(2)], {pending: {type: 'replace', route: m(3)}}), {ids, route: m(3)});
  assert.deepStrictEqual(replaced.stacks.inbox, [m(1), m(3)]);
});
