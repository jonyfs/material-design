import test from 'node:test';
import assert from 'node:assert/strict';
import {initialsFor, badgeText, badgeAnnouncement, avatarName, peopleLabel, moreLabel} from './core-text.js';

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

test('badgeText caps a numeric string like a number (#230)', () => {
  assert.equal(badgeText('1204', 999), '999+');
  assert.equal(badgeText(' 1204 ', 99), '99+');
  assert.equal(badgeText('12', 99), '12');
  assert.equal(badgeText('1.5k', 99), '1.5k');
  assert.equal(badgeText('-5', 99), '-5');
});

test('avatarName takes a translated status word and fallback name (#230)', () => {
  assert.equal(avatarName('Ada Lovelace', 'busy', {statusLabel: 'ocupada'}), 'Ada Lovelace, ocupada');
  assert.equal(avatarName('', 'online', {statusLabel: 'en linea', fallback: 'Cuenta'}), 'Cuenta, en linea');
  assert.equal(avatarName('', undefined, {fallback: 'Conta'}), 'Conta');
  assert.equal(avatarName('Ada', 'away', {}), 'Ada, away');
});

test('moreLabel names the overflow in English by default (#230)', () => {
  assert.equal(moreLabel(3), 'and 3 more');
});
