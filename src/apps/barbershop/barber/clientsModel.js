// Clients view model: this barber's clients, search, one client's visit history and the notes that barber may read.

/** The clients this barber has visits with: one row each, sorted by name, with the visit count and the latest visit start. */
function clientRows(appointments, membershipId, nameOf) {
  const by = new Map();
  for (const a of appointments) {
    if (a.membershipId !== membershipId || !a.customerId) continue;
    const row = by.get(a.customerId) ?? {id: a.customerId, name: nameOf(a.customerId) ?? 'Client', visits: 0, lastMs: a.startMs};
    row.visits += 1;
    if (a.startMs > row.lastMs) row.lastMs = a.startMs;
    by.set(a.customerId, row);
  }
  return [...by.values()].sort((x, y) => x.name.localeCompare(y.name) || (x.id < y.id ? -1 : 1));
}

/** Case-insensitive substring search on the name. An empty query keeps every row. */
function filterRows(rows, query) {
  const q = query.trim().toLowerCase();
  if (q === '') return rows;
  return rows.filter((r) => r.name.toLowerCase().includes(q));
}

/** This barber's visits of one client, newest first, with the counts that matter at the chair: done, no-show, cancelled. */
function historyOf(visits, membershipId) {
  const mine = visits.filter((v) => v.membershipId === membershipId).sort((a, b) => b.startMs - a.startMs || (a.id < b.id ? -1 : 1));
  return {
    visits: mine,
    done: mine.filter((v) => v.status === 'done').length,
    noShow: mine.filter((v) => v.status === 'no_show').length,
    cancelled: mine.filter((v) => v.status === 'cancelled').length,
  };
}

/** Notes of one client this barber may read: team notes, and the barber own notes. Owner-only notes are never shown. */
function visibleNotes(notes, customerId, membershipId) {
  return notes.filter((n) => n.customerId === customerId && (n.visibility === 'team' || (n.visibility === 'author' && n.authorMembershipId === membershipId)));
}

module.exports = {clientRows, filterRows, historyOf, visibleNotes};
