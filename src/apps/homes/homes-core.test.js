const test = require('node:test');
const assert = require('node:assert/strict');
const h = require('./homes-core');

const $ = (d) => d * 100;

test('monthlyPayment: known 30 year case', () => {
  assert.equal(h.monthlyPayment($(300000), 6, 30), 179865);
});

test('monthlyPayment: 0% rate splits the principal evenly and rounds', () => {
  assert.equal(h.monthlyPayment($(120000), 0, 10), 100000);
  assert.equal(h.monthlyPayment(1000, 0, 1), 83);
});

test('monthlyPayment: zero or invalid term, bad rate or negative principal give null', () => {
  assert.equal(h.monthlyPayment($(100000), 5, 0), null);
  assert.equal(h.monthlyPayment($(100000), 5, -3), null);
  assert.equal(h.monthlyPayment($(100000), -1, 30), null);
  assert.equal(h.monthlyPayment($(100000), Infinity, 30), null);
  assert.equal(h.monthlyPayment($(100000), NaN, 30), null);
  assert.equal(h.monthlyPayment(-5, 5, 30), null);
});

test('monthlyPayment: zero principal is zero; huge values stay finite', () => {
  assert.equal(h.monthlyPayment(0, 5, 30), 0);
  const big = h.monthlyPayment($(900000000), 12, 30);
  assert.ok(Number.isFinite(big) && big > 0);
});

test('amortize: schedule ends at exactly zero and parts add up', () => {
  const a = h.amortize($(300000), 6, 30);
  assert.equal(a.schedule.length, 360);
  assert.equal(a.schedule[359].balance, 0);
  assert.equal(a.schedule.reduce((s, m) => s + m.principal, 0), $(300000));
  assert.equal(a.totalInterest, a.totalPaid - $(300000));
  assert.ok(Math.abs(a.totalPaid - a.payment * 360) < 360);
});

test('amortize: 0% has no interest; no loan has empty schedule', () => {
  const z = h.amortize($(12000), 0, 1);
  assert.equal(z.totalInterest, 0);
  assert.equal(z.schedule[11].balance, 0);
  const none = h.amortize(0, 5, 30);
  assert.deepEqual([none.payment, none.totalPaid, none.totalInterest, none.schedule.length], [0, 0, 0, 0]);
  assert.equal(h.amortize($(1000), 5, 0), null);
});

test('balanceAfter: start, middle and past the end', () => {
  assert.equal(h.balanceAfter($(300000), 6, 30, 0), $(300000));
  const mid = h.balanceAfter($(300000), 6, 30, 180);
  assert.ok(mid > 0 && mid < $(300000));
  assert.equal(h.balanceAfter($(300000), 6, 30, 360), 0);
  assert.equal(h.balanceAfter($(300000), 6, 30, 9999), 0);
  assert.equal(h.balanceAfter($(300000), 6, 30, -4), $(300000));
});

test('downPayment clamps 0..100 and loan is the rest', () => {
  assert.equal(h.downPayment($(500000), 0), 0);
  assert.equal(h.downPayment($(500000), 20), $(100000));
  assert.equal(h.downPayment($(500000), 100), $(500000));
  assert.equal(h.downPayment($(500000), 140), $(500000));
  assert.equal(h.downPayment($(500000), -5), 0);
  assert.equal(h.loanAmount($(500000), 100), 0);
  assert.equal(h.loanAmount($(500000), 20), $(400000));
});

test('parseDollars: finite, positive, capped, whole cents', () => {
  assert.equal(h.parseDollars('450,000'), 45000000);
  assert.equal(h.parseDollars('$1,250.50'), 125050);
  for (const bad of ['', 'abc', '-1', '0', '1e999', 'Infinity', '1.234', '99999999999']) assert.ok(Number.isNaN(h.parseDollars(bad)), bad);
});

test('formatMoney and pricePerSqft', () => {
  assert.equal(h.formatMoney(45000000), '$450,000');
  assert.equal(h.formatMoney(179865), '$1,799');
  assert.equal(h.formatMoney(0), '$0');
  assert.equal(h.pricePerSqft($(450000), 1800), 250);
  assert.equal(h.pricePerSqft($(450000), 0), 0);
});

const L = (id, o) => ({id, type: 'House', price: $(300000), beds: 3, features: ['Garage'], sqft: 1500, ...o});
test('filterListings: inclusive price bounds, beds, features need all, type', () => {
  const list = [L('a', {price: $(200000)}), L('b', {price: $(300000), beds: 2}), L('c', {price: $(300001), type: 'Condo', features: ['Garage', 'Pool']})];
  const ids = (f) => h.filterListings(list, f).map((x) => x.id);
  assert.deepEqual(ids({}), ['a', 'b', 'c']);
  assert.deepEqual(ids({price: [$(200000), $(300000)]}), ['a', 'b']);
  assert.deepEqual(ids({minBeds: 3}), ['a', 'c']);
  assert.deepEqual(ids({features: ['Garage', 'Pool']}), ['c']);
  assert.deepEqual(ids({type: 'Condo'}), ['c']);
  assert.deepEqual(ids({minBeds: 9}), []);
});

test('sortListings is stable and does not mutate', () => {
  const list = [L('a', {price: 5}), L('b', {price: 9}), L('c', {price: 5})];
  assert.deepEqual(h.sortListings(list, 'price-asc').map((x) => x.id), ['a', 'c', 'b']);
  assert.deepEqual(h.sortListings(list, 'price-desc').map((x) => x.id), ['b', 'a', 'c']);
  assert.deepEqual(list.map((x) => x.id), ['a', 'b', 'c']);
});

test('tourConflict: same day overlap only; touching ends are fine', () => {
  const tours = [{id: 't1', day: 2, start: 600, minutes: 30}];
  assert.equal(h.tourConflict(tours, {day: 2, start: 615, minutes: 30}), true);
  assert.equal(h.tourConflict(tours, {day: 2, start: 630, minutes: 30}), false);
  assert.equal(h.tourConflict(tours, {day: 3, start: 600, minutes: 30}), false);
  assert.equal(h.tourConflict(tours, {day: 2, start: 615, minutes: 30}, 't1'), false);
});

test('formatMinutes and plural', () => {
  assert.equal(h.formatMinutes(17 * 60 + 30), '17:30');
  assert.equal(h.formatMinutes(9 * 60), '09:00');
  assert.equal(h.plural(1, 'home'), '1 home');
  assert.equal(h.plural(0, 'home'), '0 homes');
});
