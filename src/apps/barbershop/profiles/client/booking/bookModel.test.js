const test = require('node:test');
const assert = require('node:assert');
const {isOnList} = require('./bookModel');

const list = [{id: 'w1'}];
test('on the waitlist while the entry joined from this screen is still there', () => {
  assert.equal(isOnList({phase: 'taken', waitlistEntryId: 'w1'}, list), true);
});
test('leaving the list or accepting an offer removes the entry, and with it the claim (#475)', () => {
  assert.equal(isOnList({phase: 'taken', waitlistEntryId: 'w1'}, []), false);
  assert.equal(isOnList({phase: 'taken', waitlistEntryId: 'w1'}, [{id: 'w2'}]), false);
});
test('a taken time is not the waitlist before joining', () => {
  assert.equal(isOnList({phase: 'taken', waitlistEntryId: null}, list), false);
});
test('the entry alone does not count once the wizard left the taken step', () => {
  assert.equal(isOnList({phase: 'edit', waitlistEntryId: 'w1'}, list), false);
});
