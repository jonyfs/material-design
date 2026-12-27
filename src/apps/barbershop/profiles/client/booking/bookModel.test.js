const test = require('node:test');
const assert = require('node:assert');
const {isOnList} = require('./bookModel');

test('on the waitlist whatever the message says', () => {
  assert.equal(isOnList({phase: 'taken', onWaitlist: true, message: 'Position 2 in the queue.'}), true);
});
test('a taken time is not the waitlist, even if the message reads like it', () => {
  assert.equal(isOnList({phase: 'taken', onWaitlist: false, message: 'You are number 2 in line.'}), false);
});
test('the flag alone does not count once the wizard left the taken step', () => {
  assert.equal(isOnList({phase: 'edit', onWaitlist: true, message: null}), false);
});
