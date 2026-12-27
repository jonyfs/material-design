/** The client is on the waitlist for the taken time: read from the booking state, never from the wording of its message. */
const isOnList = (book) => book.phase === 'taken' && book.onWaitlist;

module.exports = {isOnList};
