const test = require('node:test');
const assert = require('node:assert');
const {isOnList, isFulfilledBy, undoOffer} = require('./bookModel');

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
test('accepting the offer for the entry joined from the taken step fulfils that step', () => {
  assert.equal(isFulfilledBy({phase: 'taken', waitlistEntryId: 'w1'}, 'w1'), true);
});
test('an offer for another entry, or before joining, leaves the taken step as it is', () => {
  assert.equal(isFulfilledBy({phase: 'taken', waitlistEntryId: 'w1'}, 'w2'), false);
  assert.equal(isFulfilledBy({phase: 'taken', waitlistEntryId: null}, 'w1'), false);
});
test('a draft started after the taken step is not fulfilled by the offer', () => {
  assert.equal(isFulfilledBy({phase: 'edit', waitlistEntryId: 'w1'}, 'w1'), false);
});

/* The state an accepted offer leaves: the booking added, the entry gone, and the taken step reset. */
const before = {phase: 'taken', step: 3, serviceIds: ['cut'], waitlistEntryId: 'w2'};
const after = {phase: 'edit', step: 0, serviceIds: ['cut'], waitlistEntryId: null};
const accepted = {mine: [{id: 's1'}, {id: 's2'}], waitlist: [{id: 'w1'}, {id: 'w3'}], book: after};
const undo = {id: 's2', entry: {id: 'w2'}, index: 1, book: {before, after}};

test('undoing an accepted offer removes that booking and puts the entry back where it was', () => {
  const patch = undoOffer(accepted, undo);
  assert.deepEqual(patch.mine, [{id: 's1'}]);
  assert.deepEqual(patch.waitlist, [{id: 'w1'}, {id: 'w2'}, {id: 'w3'}]);
  assert.equal(patch.tab, 'waitlist');
});
test('undoing returns Book to the taken step the offer had fulfilled', () => {
  assert.equal(undoOffer(accepted, undo).book, before);
});
test('undoing leaves a draft edited after the accept alone', () => {
  const patch = undoOffer({...accepted, book: {...after, step: 2}}, undo);
  assert.equal('book' in patch, false);
});
test('undoing an offer that did not reset Book leaves Book alone', () => {
  const patch = undoOffer(accepted, {...undo, book: undefined});
  assert.equal('book' in patch, false);
});
