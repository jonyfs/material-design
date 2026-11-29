const test = require('node:test');
const assert = require('node:assert/strict');
const {clock, overlaps, isFree, cost, validateBooking, freeSlots, defaultHours, openOn} = require('./logic');

test('overlaps is true for intersecting ranges and false for touching ones', () => {
  assert.equal(overlaps({start: 9, end: 11}, {start: 10, end: 12}), true);
  assert.equal(overlaps({start: 9, end: 11}, {start: 11, end: 12}), false);
});
test('isFree ignores other spaces, other days and cancelled bookings', () => {
  const b = [{space: 's1', day: '2026-06-16', start: 9, end: 11, status: 'active'}, {space: 's1', day: '2026-06-16', start: 13, end: 15, status: 'cancelled'}];
  assert.equal(isFree(b, 's1', '2026-06-16', 10, 12), false);
  assert.equal(isFree(b, 's2', '2026-06-16', 10, 12), true);
  assert.equal(isFree(b, 's1', '2026-06-17', 10, 12), true);
  assert.equal(isFree(b, 's1', '2026-06-16', 13, 14), true);
});
test('cost charges the hourly rate and caps at the day rate', () => {
  const sp = {rate: 6, dayRate: 30};
  assert.equal(cost(sp, 9, 12, false), 18);
  assert.equal(cost(sp, 9, 17, false), 30);
});
test('cost gives members 20 percent off', () => {
  assert.equal(cost({rate: 10, dayRate: 100}, 9, 11, true), 16);
});
test('validateBooking checks order, length and opening hours', () => {
  const hours = {open: 8, close: 20};
  assert.equal(validateBooking({start: 11, end: 10}, hours), 'End time must be after the start');
  assert.equal(validateBooking({start: 9, end: 9.5}, hours), 'Book at least 1 hour');
  assert.equal(validateBooking({start: 9, end: 18}, hours), 'Book at most 8 hours');
  assert.equal(validateBooking({start: 7, end: 9}, hours), 'Outside opening hours (8:00 to 20:00)');
  assert.equal(validateBooking({start: 9, end: 11}, hours), null);
});
test('freeSlots lists one hour starts that fit before closing and do not overlap', () => {
  const b = [{space: 's1', day: 'd', start: 10, end: 12, status: 'active'}];
  assert.deepEqual(freeSlots(b, 's1', 'd', {open: 8, close: 13}), [8, 9, 12]);
});
test('defaultHours is Monday first, open Monday to Friday and closed on the weekend', () => {
  const h = defaultHours();
  assert.equal(h.length, 7);
  assert.equal(h[0].open, true);
  assert.equal(h[4].open, true);
  assert.equal(h[5].open, false);
  assert.equal(h[6].open, false);
  assert.deepEqual(h[0].intervals, [{start: '08:00', end: '20:00'}]);
});
test('openOn uses the first and last interval of an open day', () => {
  const h = defaultHours();
  h[1] = {open: true, intervals: [{start: '09:00', end: '12:00'}, {start: '13:00', end: '17:30'}]};
  assert.deepEqual(openOn(h, '2026-06-16'), {open: 9, close: 17.5});
});
test('openOn reads the editor value for a date', () => {
  const h = defaultHours();
  assert.deepEqual(openOn(h, '2026-06-16'), {open: 8, close: 20});
  assert.equal(openOn(h, '2026-06-14'), null);
});

test('clock formats decimal hours as 24 hour text with padded minutes', () => {
  assert.equal(clock(17.5), '17:30');
  assert.equal(clock(8), '8:00');
  assert.equal(clock(9 + 5 / 60), '9:05');
});
test('validateBooking names a half hour closing time as 17:30', () => {
  assert.equal(validateBooking({start: 16, end: 18}, {open: 8, close: 17.5}), 'Outside opening hours (8:00 to 17:30)');
});
