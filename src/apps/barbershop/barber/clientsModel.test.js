const test = require('node:test');
const assert = require('node:assert');
const clients = require('./clientsModel');

const visit = (id, customerId, membershipId, status, startMs) => ({id, customerId, membershipId, status, startMs});

test('clients are the customers of this barber, each once, sorted by name, with visit counts', () => {
  const appts = [
    visit('a1', 'c2', 'm1', 'done', 10),
    visit('a2', 'c1', 'm1', 'no_show', 20),
    visit('a3', 'c1', 'm1', 'done', 30),
    visit('a4', 'c3', 'm2', 'done', 40),
    visit('a5', null, 'm1', 'done', 50),
  ];
  const names = {c1: 'Ana Lee', c2: 'Ben Ortiz', c3: 'Cy Wu'};
  const rows = clients.clientRows(appts, 'm1', (id) => names[id]);
  assert.deepStrictEqual(rows.map((r) => [r.id, r.name, r.visits, r.lastMs]), [['c1', 'Ana Lee', 2, 30], ['c2', 'Ben Ortiz', 1, 10]]);
});

test('search matches part of the name without case, and an empty search keeps everyone', () => {
  const rows = [{id: 'c1', name: 'Ana Lee'}, {id: 'c2', name: 'Ben Ortiz'}];
  assert.strictEqual(clients.filterRows(rows, '').length, 2);
  assert.deepStrictEqual(clients.filterRows(rows, 'ORT').map((r) => r.id), ['c2']);
  assert.deepStrictEqual(clients.filterRows(rows, '  lee ').map((r) => r.id), ['c1']);
  assert.deepStrictEqual(clients.filterRows(rows, 'zzz'), []);
});

test('history counts only this barber visits by outcome, newest first', () => {
  const visits = [
    visit('a1', 'c1', 'm1', 'done', 10),
    visit('a2', 'c1', 'm1', 'no_show', 30),
    visit('a3', 'c1', 'm1', 'cancelled', 20),
    visit('a4', 'c1', 'm2', 'done', 40),
  ];
  const h = clients.historyOf(visits, 'm1');
  assert.deepStrictEqual([h.done, h.noShow, h.cancelled], [1, 1, 1]);
  assert.deepStrictEqual(h.visits.map((v) => v.id), ['a2', 'a3', 'a1']);
});

test('notes show team notes and this barber own notes, never owner-only notes of others', () => {
  const notes = [
    {id: 'n1', customerId: 'c1', authorMembershipId: 'm2', visibility: 'team', text: 'Likes low fade'},
    {id: 'n2', customerId: 'c1', authorMembershipId: 'm1', visibility: 'author', text: 'Sensitive scalp'},
    {id: 'n3', customerId: 'c1', authorMembershipId: 'm2', visibility: 'owner_only', text: 'Owner only'},
    {id: 'n4', customerId: 'c2', authorMembershipId: 'm1', visibility: 'team', text: 'Other client'},
    {id: 'n5', customerId: 'c1', authorMembershipId: 'm2', visibility: 'author', text: 'Someone else author'},
  ];
  assert.deepStrictEqual(clients.visibleNotes(notes, 'c1', 'm1').map((n) => n.id), ['n1', 'n2']);
});
