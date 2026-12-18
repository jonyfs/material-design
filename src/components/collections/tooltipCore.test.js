import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSED, tooltipReduce, isOpen} from './tooltipCore.js';

const run = (...events) => events.reduce(tooltipReduce, CLOSED);

test('closed until something opens it', () => {
  assert.equal(isOpen(CLOSED), false);
});

test('hover, focus and long press each open it', () => {
  assert.equal(isOpen(run('hoverIn')), true);
  assert.equal(isOpen(run('focus')), true);
  assert.equal(isOpen(run('longPress')), true);
});

test('it stays open while any one reason remains', () => {
  assert.equal(isOpen(run('hoverIn', 'focus', 'hoverOut')), true);
  assert.equal(isOpen(run('hoverIn', 'focus', 'hoverOut', 'blur')), false);
});

test('Escape closes it whatever held it open, and the next event reopens it', () => {
  assert.equal(isOpen(run('hoverIn', 'focus', 'longPress', 'escape')), false);
  assert.equal(isOpen(run('hoverIn', 'escape', 'hoverIn')), true);
});

test('hoverable (WCAG 1.4.13): the pointer moving from the trigger onto the tooltip keeps it open', () => {
  assert.equal(isOpen(run('hoverIn', 'hoverOut', 'contentIn')), true);
  assert.equal(isOpen(run('hoverIn', 'contentIn', 'hoverOut')), true);
  assert.equal(isOpen(run('hoverIn', 'hoverOut', 'contentIn', 'contentOut')), false);
});

test('hovering the tooltip content alone opens nothing it was not already open for', () => {
  assert.equal(isOpen(run('contentOut')), false);
});

test('Escape closes it even while the pointer is over the tooltip content', () => {
  assert.equal(isOpen(run('hoverIn', 'contentIn', 'escape')), false);
  assert.equal(isOpen(run('contentIn', 'escape')), false);
});

test('touch: a long press stays open after the finger lifts', () => {
  assert.equal(isOpen(run('pressIn', 'longPress', 'pressOut')), true);
});

test('touch: it closes on a tap elsewhere, a new press, blur or Escape', () => {
  assert.equal(isOpen(run('pressIn', 'longPress', 'pressOut', 'outside')), false);
  assert.equal(isOpen(run('pressIn', 'longPress', 'pressOut', 'pressIn')), false);
  assert.equal(isOpen(run('pressIn', 'longPress', 'pressOut', 'blur')), false);
  assert.equal(isOpen(run('pressIn', 'longPress', 'pressOut', 'escape')), false);
});

test('a tap outside does not close a tooltip that keyboard focus holds open', () => {
  assert.equal(isOpen(run('focus', 'outside')), true);
});

test('keyboard (#225): Tab from the trigger into a rich tooltip keeps it open while focus is inside it', () => {
  assert.equal(isOpen(run('focus', 'focusToContent')), true);
  assert.equal(isOpen(run('focus', 'focusToContent', 'contentFocus')), true);
});

test('keyboard (#225): focus leaving the tooltip content closes it; Escape closes it from inside', () => {
  assert.equal(isOpen(run('focus', 'focusToContent', 'contentFocus', 'contentBlur')), false);
  assert.equal(isOpen(run('focus', 'focusToContent', 'contentFocus', 'escape')), false);
  assert.equal(isOpen(run('focus', 'focusToContent', 'contentBlur', 'focus')), true);
});
