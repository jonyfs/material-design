import test from 'node:test';
import assert from 'node:assert';
import {initNav, navReducer, currentRoute, canGoBack, syncNav, sameRoute} from './nav-core.js';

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
test('syncNav takes the stack the shell asked for once the app shows its top', () => {
  const asked = (stack) => ({pending: {section: 'inbox', stack}});
  const push = at([m(1), m(2)], asked([m(1), m(2), m(1)]));
  assert.strictEqual(syncNav(push, {ids, route: m(2)}), push, 'not taken yet: nothing moves');
  const pushed = syncNav(push, {ids, route: m(1)});
  assert.deepStrictEqual(pushed.stacks.inbox, [m(1), m(2), m(1)]);
  assert.strictEqual(pushed.pending, undefined);
  assert.deepStrictEqual(syncNav(at([m(1), m(2)], asked([m(1), m(3)])), {ids, route: m(3)}).stacks.inbox, [m(1), m(3)]);
  assert.deepStrictEqual(syncNav(at([m(1), m(1)], asked([m(1)])), {ids, route: m(1)}).stacks.inbox, [m(1)], 'back over the same route');
  const renamed = {...m(3), title: 'New'};
  assert.deepStrictEqual(syncNav(at([m(1), m(2)], asked([m(1), m(3)])), {ids, route: renamed}).stacks.inbox, [m(1), renamed]);
});
test('syncNav keeps the asked stack to the section it was asked in', () => {
  const s = {section: 'sent', stacks: {inbox: [], sent: []}, pending: {section: 'inbox', stack: [m(1), m(2)]}};
  assert.deepStrictEqual(syncNav(s, {ids, route: m(2)}).stacks.sent, [m(2)]);
});
test('syncNav does not open a route in the section it falls back to', () => {
  const s = at([]);
  assert.strictEqual(syncNav(s, {ids, section: 'admin', route: m(1)}), s);
});
test('syncNav keeps the asked stack while its section shows the root before the route', () => {
  const s = {section: 'inbox', stacks: {inbox: [m(1)], sent: [m(3), m(4)]}, pending: {section: 'sent', stack: [m(3), m(4)]}};
  const root = syncNav(s, {ids, section: 'sent', route: null});
  assert.deepStrictEqual(root.stacks.sent, []);
  assert.strictEqual(syncNav(root, {ids, section: 'sent', route: null}), root);
  assert.deepStrictEqual(syncNav(root, {ids, section: 'sent', route: m(4)}).stacks.sent, [m(3), m(4)]);
});
test('syncNav keeps the asked stack through a root answer when the shell keeps the section', () => {
  const s = {section: 'sent', stacks: {inbox: [m(1)], sent: [m(3), m(4)]}, pending: {section: 'sent', stack: [m(3), m(4)], arriving: true}};
  const root = syncNav(s, {ids, route: null});
  assert.deepStrictEqual(root.stacks.sent, []);
  assert.deepStrictEqual(syncNav(root, {ids, route: m(4)}).stacks.sent, [m(3), m(4)]);
  assert.strictEqual(syncNav(root, {ids: ['inbox'], route: null}).pending, undefined, 'left: the move is done with');
});
test('syncNav drops the asked stack once its section was shown at the root and left', () => {
  const s = {section: 'inbox', stacks: {inbox: [m(1)], sent: [m(3), m(4)]}, pending: {section: 'sent', stack: [m(3), m(4)]}};
  const root = syncNav(s, {ids, section: 'sent', route: null});
  for (const route of [m(1), null]) {
    const left = syncNav(root, {ids, section: 'inbox', route});
    assert.strictEqual(left.pending, undefined);
    assert.deepStrictEqual(syncNav(left, {ids, section: 'sent', route: m(4)}).stacks.sent, [m(4)]);
  }
});
