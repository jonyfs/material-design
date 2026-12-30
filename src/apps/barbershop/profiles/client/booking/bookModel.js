/** The client is on the waitlist for the taken time: the entry joined from here is still on the list (leaving or accepting an offer removes it). */
const isOnList = (book, waitlist) => book.phase === 'taken' && waitlist.some((w) => w.id === book.waitlistEntryId);

/** Accepting the offer for that entry books what the taken step was waiting for, so the step is over. */
const isFulfilledBy = (book, entryId) => book.phase === 'taken' && book.waitlistEntryId === entryId;

/**
 * Undo of an accepted offer: the booking goes, the entry returns to its place in line (offers are built for the first
 * one) and the client is taken back to the list. `book` is set when accepting reset the wizard; it is put back only
 * while the wizard is still as the accept left it, so a later draft is kept.
 */
const undoOffer = (state, {id, entry, index, book}) => ({
  mine: state.mine.filter((b) => b.id !== id),
  waitlist: [...state.waitlist.slice(0, index), entry, ...state.waitlist.slice(index)],
  tab: 'waitlist',
  ...(book && state.book === book.after ? {book: book.before} : null),
});

module.exports = {isOnList, isFulfilledBy, undoOffer};
