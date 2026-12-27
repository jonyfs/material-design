import test from 'node:test';
import assert from 'node:assert/strict';
import {dayNote, isBlocked, tabStop, dayBox, DAY_WIDTH, DAY_GAP} from './weekStripDay.ts';

test('dayNote: the default words are the ones the strip has always said', () => {
  assert.equal(dayNote('open'), '');
  assert.equal(dayNote(undefined), '');
  assert.equal(dayNote('few'), ', few times left');
  assert.equal(dayNote('full'), ', fully booked');
  assert.equal(dayNote('closed'), ', closed');
  assert.equal(dayNote('none'), ', nothing available');
  assert.equal(dayNote('unknown'), ', availability unknown');
});

test('dayNote: a word can be replaced; an undefined one keeps the default', () => {
  assert.equal(dayNote('full', {full: 'complet'}), ', complet');
  assert.equal(dayNote('full', {full: undefined}), ', fully booked');
  assert.equal(dayNote('few', {full: 'complet'}), ', few times left');
});

test('isBlocked: only a closed day without selectable', () => {
  assert.equal(isBlocked({date: 'd', availability: 'closed'}), true);
  assert.equal(isBlocked({date: 'd', availability: 'closed', selectable: true}), false);
  for (const availability of ['open', 'few', 'full', 'none', 'unknown', undefined]) assert.equal(isBlocked({date: 'd', availability}), false);
});

const week = [{date: 'a', availability: 'closed', selectable: true}, {date: 'b', availability: 'open'}, {date: 'c', availability: 'closed'}];

test('tabStop: the chosen day, a selectable closed one included', () => {
  assert.equal(tabStop(week, 'a'), 0);
  assert.equal(tabStop(week, 'b'), 1);
});

test('tabStop: nothing chosen, or a blocked day chosen, falls to the first day that is not closed', () => {
  assert.equal(tabStop(week, undefined), 1);
  assert.equal(tabStop(week, 'c'), 1);
});

test('tabStop: every day closed falls to the first one that can be chosen', () => {
  assert.equal(tabStop([{date: 'a', availability: 'closed'}, {date: 'b', availability: 'closed', selectable: true}], undefined), 1);
  assert.equal(tabStop([{date: 'a', availability: 'closed'}], undefined), 0);
});

const step = DAY_WIDTH + DAY_GAP;
test('dayBox: days sit a day and a gap apart, and the content ends at the last one', () => {
  assert.deepEqual(dayBox({index: 6, count: 14, rtl: false}), {x: 6 * step, width: DAY_WIDTH, content: 14 * step - DAY_GAP, peek: DAY_WIDTH / 2});
});

test('dayBox: right to left the first day is at the right end', () => {
  const {content} = dayBox({index: 0, count: 14, rtl: true});
  assert.equal(dayBox({index: 0, count: 14, rtl: true}).x, content - DAY_WIDTH);
  assert.equal(dayBox({index: 13, count: 14, rtl: true}).x, 0);
});
