import test from 'node:test';
import assert from 'node:assert/strict';
import {navItemLabel} from './navCopy.ts';

const el = (props) => ({$$typeof: Symbol.for('react.transitional.element'), type: () => null, props});

test('no badge: the name is just the label', () => {
  assert.equal(navItemLabel('Messages', undefined), 'Messages');
  assert.equal(navItemLabel('Messages', null), 'Messages');
});
test('badge with count and label: "Messages, 3 new", visible label stays contained', () => {
  const name = navItemLabel('Messages', el({count: 3, label: 'new'}));
  assert.equal(name, 'Messages, 3 new');
  assert.ok(name.includes('Messages'));
});
test('badge count only, and dot badge', () => {
  assert.equal(navItemLabel('Inbox', el({count: 12})), 'Inbox, 12');
  assert.equal(navItemLabel('Inbox', el({label: 'New activity'})), 'Inbox, New activity');
  assert.equal(navItemLabel('Inbox', el({})), 'Inbox, New activity');
});
test('explicit badgeLabel wins, blank drops the badge from the name', () => {
  assert.equal(navItemLabel('Inbox', el({count: 3}), '3 unread'), 'Inbox, 3 unread');
  assert.equal(navItemLabel('Inbox', el({count: 3}), ''), 'Inbox');
});
test('a non-element badge node gives the plain label', () => {
  assert.equal(navItemLabel('Inbox', 'x'), 'Inbox');
});
