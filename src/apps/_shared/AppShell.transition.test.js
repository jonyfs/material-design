const test = require('node:test');
const assert = require('node:assert/strict');
const {firstScene, nextScene, settle} = require('./AppShell.transition');

const at = (section, depth, route = null, push = true) => ({section, depth, route, push});
const A = {screen: 'a'}, B = {screen: 'b'};

test('the first scene is at rest', () => {
  assert.equal(firstScene(at('inbox', 0)).leaving, null);
});
test('nothing changed: the same scene object, so a render does not loop', () => {
  const s = firstScene(at('inbox', 0));
  assert.equal(nextScene(s, at('inbox', 0)), s);
});
test('a push moves forward and the section leaves', () => {
  const s = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  assert.equal(s.dir, 1);
  assert.equal(s.leaving, 'section');
  assert.equal(s.route, A);
});
test('a pop moves back and the detail leaves under the id it was shown with', () => {
  const pushed = settle(nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A)), 1);
  const s = nextScene(pushed, at('inbox', 0));
  assert.equal(s.dir, -1);
  assert.deepEqual(s.leaving, {id: pushed.id, route: A});
  assert.notEqual(s.id, pushed.id);
});
test('a detail pushed over a detail: the first one leaves', () => {
  const one = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  const two = nextScene(one, at('inbox', 2, B));
  assert.deepEqual(two.leaving, {id: one.id, route: A});
});
test('push, pop, push without waiting: only the last screen left behind is leaving, and every visit has its own id', () => {
  const one = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  const two = nextScene(one, at('inbox', 0));
  const three = nextScene(two, at('inbox', 1, B));
  assert.equal(three.leaving, 'section');
  assert.equal(new Set([one.id, two.id, three.id]).size, 3);
});
test('replace keeps the visit and does not move', () => {
  const one = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  const s = nextScene(settle(one, one.id), at('inbox', 1, B));
  assert.equal(s.id, one.id);
  assert.equal(s.route, B);
  assert.equal(s.leaving, null);
});
test('a section switch and the pane layout are instant, also in the middle of a push', () => {
  const pushing = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  assert.equal(nextScene(pushing, at('sent', 0)).leaving, null);
  assert.equal(nextScene(pushing, at('inbox', 1, A, false)).leaving, null);
  assert.equal(nextScene(firstScene(at('inbox', 0, null, false)), at('inbox', 1, A, false)).leaving, null);
});
test('a change of layout with a detail open is the same visit, at rest, in both directions', () => {
  const pushing = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  const pane = nextScene(pushing, at('inbox', 1, A, false));
  assert.equal(pane.id, pushing.id);
  assert.equal(pane.leaving, null);
  const phone = nextScene(pane, at('inbox', 1, A));
  assert.equal(phone.id, pushing.id);
  assert.equal(phone.leaving, null);
  assert.deepEqual(nextScene(phone, at('inbox', 0)).leaving, {id: phone.id, route: A});
});
test('a push or a pop inside the pane is another visit, at rest, so no state of one detail shows under the next', () => {
  const one = nextScene(firstScene(at('inbox', 0, null, false)), at('inbox', 1, A, false));
  const two = nextScene(one, at('inbox', 2, B, false));
  const back = nextScene(two, at('inbox', 1, A, false));
  assert.equal(new Set([one.id, two.id, back.id]).size, 3);
  assert.equal(two.leaving, null);
  assert.equal(back.leaving, null);
  const phone = nextScene(two, at('inbox', 2, B));
  assert.equal(phone.id, two.id);
  assert.notEqual(nextScene(phone, at('inbox', 3, A)).id, phone.id);
});
test('settling ends only its own transition', () => {
  const one = nextScene(firstScene(at('inbox', 0)), at('inbox', 1, A));
  const two = nextScene(one, at('inbox', 0));
  assert.equal(settle(two, one.id), two);
  assert.equal(settle(two, two.id).leaving, null);
});
