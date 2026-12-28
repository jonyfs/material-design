/** The client is on the waitlist for the taken time: the entry joined from here is still on the list (leaving or accepting an offer removes it). */
const isOnList = (book, waitlist) => book.phase === 'taken' && waitlist.some((w) => w.id === book.waitlistEntryId);

module.exports = {isOnList};
