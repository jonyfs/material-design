import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTime, nearestMinuteTick, convertTime, hourFits} from './timeValue.ts';

test('normalizeTime: in-range values pass through unchanged', () => {
  assert.deepEqual(normalizeTime({hour: 9, minute: 30, period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: 12, minute: 0, period: 'PM'}), {hour: 12, minute: 0, period: 'PM'});
  assert.deepEqual(normalizeTime({hour: 1, minute: 59, period: 'PM'}), {hour: 1, minute: 59, period: 'PM'});
});

test('normalizeTime: hour is clamped to 1-12 and minute to 0-59, the same clamp the keyboard fields apply', () => {
  assert.equal(normalizeTime({hour: 13, minute: 0, period: 'AM'}).hour, 12);
  assert.equal(normalizeTime({hour: -1, minute: 0, period: 'AM'}).hour, 1);
  assert.equal(normalizeTime({hour: 9, minute: 75, period: 'AM'}).minute, 59);
  assert.equal(normalizeTime({hour: 9, minute: -1, period: 'AM'}).minute, 0);
});

test('normalizeTime: a 13 is not read as 1 PM, so the period the caller passed is kept', () => {
  assert.deepEqual(normalizeTime({hour: 13, minute: 0, period: 'AM'}), {hour: 12, minute: 0, period: 'AM'});
});

test('normalizeTime: fractions are rounded', () => {
  assert.equal(normalizeTime({hour: 9.6, minute: 30.4, period: 'AM'}).hour, 10);
  assert.equal(normalizeTime({hour: 9.6, minute: 30.4, period: 'AM'}).minute, 30);
});

test('normalizeTime: a value that is not a finite number is treated as missing (defaults 9 and 30)', () => {
  assert.deepEqual(normalizeTime({hour: NaN, minute: NaN, period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: Infinity, minute: -Infinity, period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
});

test('normalizeTime: period is matched without case; anything else is AM', () => {
  assert.equal(normalizeTime({hour: 9, minute: 30, period: 'am'}).period, 'AM');
  assert.equal(normalizeTime({hour: 9, minute: 30, period: 'pm'}).period, 'PM');
  assert.equal(normalizeTime({hour: 9, minute: 30, period: 'noon'}).period, 'AM');
  assert.equal(normalizeTime({hour: 9, minute: 30, period: undefined}).period, 'AM');
});

test('nearestMinuteTick: the dial marks the closest 5-minute tick, wrapping 58 to 00', () => {
  assert.equal(nearestMinuteTick(30), 30);
  assert.equal(nearestMinuteTick(32), 30);
  assert.equal(nearestMinuteTick(33), 35);
  assert.equal(nearestMinuteTick(58), 0);
  assert.equal(nearestMinuteTick(0), 0);
});

test('normalizeTime: hour 0 is 12 on a 12-hour clock (12 AM), not 1', () => {
  assert.deepEqual(normalizeTime({hour: 0, minute: 15, period: 'AM'}), {hour: 12, minute: 15, period: 'AM'});
  assert.equal(normalizeTime({hour: 0, minute: 0, period: 'PM'}).hour, 12);
  assert.equal(normalizeTime({hour: 0.4, minute: 0, period: 'AM'}).hour, 12);
});

test('normalizeTime: a numeric string is read as its number (a prop from a text field or a URL)', () => {
  assert.deepEqual(normalizeTime({hour: '10', minute: '05', period: 'PM'}), {hour: 10, minute: 5, period: 'PM'});
  assert.deepEqual(normalizeTime({hour: ' 7 ', minute: '45.4', period: 'AM'}), {hour: 7, minute: 45, period: 'AM'});
  /* the same clamp and hour-0 rule as a number */
  assert.equal(normalizeTime({hour: '13', minute: '0'}).hour, 12);
  assert.equal(normalizeTime({hour: '0', minute: '0'}).hour, 12);
});

test('normalizeTime: a string that is not a number falls back to the default; an empty string is not 0', () => {
  assert.deepEqual(normalizeTime({hour: '', minute: '  ', period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: 'abc', minute: '1e2x', period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: 'Infinity', minute: 'NaN', period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
});

test('normalizeTime: hex, binary, octal and exponent strings are not numbers here, though Number() reads them', () => {
  /* Number('0x10') is 16 and Number('1e1') is 10: a loose parse would show 12:10, not the default 9:30 */
  assert.deepEqual(normalizeTime({hour: '0x10', minute: '1e1', period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: '0b1', minute: '0o7', period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: '1E1', minute: '1_0', period: 'AM'}), {hour: 9, minute: 30, period: 'AM'});
});

test('normalizeTime h23: hour runs 0-23, 0 stays 0, and period follows the hour, not the prop', () => {
  assert.deepEqual(normalizeTime({hour: 0, minute: 15, period: 'PM'}, 'h23'), {hour: 0, minute: 15, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: 11, minute: 0, period: 'PM'}, 'h23'), {hour: 11, minute: 0, period: 'AM'});
  assert.deepEqual(normalizeTime({hour: 12, minute: 0}, 'h23'), {hour: 12, minute: 0, period: 'PM'});
  assert.deepEqual(normalizeTime({hour: 23, minute: 59, period: 'AM'}, 'h23'), {hour: 23, minute: 59, period: 'PM'});
});

test('normalizeTime h23: out of range is clamped, rounded, and missing values use the default 9', () => {
  assert.equal(normalizeTime({hour: 24, minute: 0}, 'h23').hour, 23);
  assert.equal(normalizeTime({hour: -1, minute: 0}, 'h23').hour, 0);
  assert.equal(normalizeTime({hour: 14.6, minute: 0}, 'h23').hour, 15);
  assert.equal(normalizeTime({hour: NaN, minute: 0}, 'h23').hour, 9);
  assert.equal(normalizeTime({hour: '17', minute: 0}, 'h23').hour, 17);
});

test('a time is carried to the other clock: PM adds 12 going to h23, and comes back', () => {
  assert.deepEqual(convertTime({hour: 3, minute: 20, period: 'PM'}, 'h23'), {hour: 15, minute: 20, period: 'PM'});
  assert.deepEqual(convertTime({hour: 12, minute: 0, period: 'AM'}, 'h23'), {hour: 0, minute: 0, period: 'AM'});
  assert.deepEqual(convertTime({hour: 12, minute: 0, period: 'PM'}, 'h23'), {hour: 12, minute: 0, period: 'PM'});
  assert.deepEqual(convertTime({hour: 15, minute: 20, period: 'PM'}, 'h12'), {hour: 3, minute: 20, period: 'PM'});
  assert.deepEqual(convertTime({hour: 0, minute: 0, period: 'AM'}, 'h12'), {hour: 12, minute: 0, period: 'AM'});
});

test('an hour fits a clock when the clock can show it as it is', () => {
  for (const h of [0, 12, '7']) assert.equal(hourFits(h, 'h12'), true);
  for (const h of [13, 15, -1, NaN, '', undefined]) assert.equal(hourFits(h, 'h12'), false);
  assert.equal(hourFits(23, 'h23'), true);
  assert.equal(hourFits(24, 'h23'), false);
});
