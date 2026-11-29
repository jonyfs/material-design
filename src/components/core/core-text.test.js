import test from 'node:test';
import assert from 'node:assert/strict';
import {initialsFor, badgeText, badgeAnnouncement, avatarName, peopleLabel} from './core-text.js';

test('initialsFor uses first and last word', () => {
  assert.equal(initialsFor('Ada Lovelace'), 'AL');
  assert.equal(initialsFor('Ada King Lovelace'), 'AL');
  assert.equal(initialsFor('  marina  '), 'M');
  assert.equal(initialsFor(''), '');
  assert.equal(initialsFor(undefined), '');
  assert.equal(initialsFor('   '), '');
});

test('badgeText caps numbers only', () => {
  assert.equal(badgeText(3), '3');
  assert.equal(badgeText(100, 99), '99+');
  assert.equal(badgeText(99, 99), '99');
  assert.equal(badgeText('new'), 'new');
  assert.equal(badgeText(0), '0');
});

test('badgeAnnouncement keeps the real count', () => {
  assert.equal(badgeAnnouncement(1200, 'unread messages'), '1200 unread messages');
  assert.equal(badgeAnnouncement(3), '3');
});

test('avatarName falls back to Account and appends presence', () => {
  assert.equal(avatarName('Ada Lovelace', 'online'), 'Ada Lovelace, online');
  assert.equal(avatarName('', undefined), 'Account');
  assert.equal(avatarName('   ', 'busy'), 'Account, busy');
});

test('peopleLabel pluralises', () => {
  assert.equal(peopleLabel(1), '1 person');
  assert.equal(peopleLabel(0), '0 people');
  assert.equal(peopleLabel(5), '5 people');
});
