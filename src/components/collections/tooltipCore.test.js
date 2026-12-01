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
