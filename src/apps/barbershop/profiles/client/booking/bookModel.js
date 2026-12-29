/** The client is on the waitlist for the taken time: the entry joined from here is still on the list (leaving or accepting an offer removes it). */
const isOnList = (book, waitlist) => book.phase === 'taken' && waitlist.some((w) => w.id === book.waitlistEntryId);

/** Accepting the offer for that entry books what the taken step was waiting for, so the step is over. */
const isFulfilledBy = (book, entryId) => book.phase === 'taken' && book.waitlistEntryId === entryId;

module.exports = {isOnList, isFulfilledBy};
