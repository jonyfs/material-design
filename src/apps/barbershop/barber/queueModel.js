// Queue view model: walk-ins of this session, the engine's waitlist for this barber, and the offers each open gap could take.

/** Walk-ins with their queue status: still waiting first in arrival order, then the served and the left. */
function walkInRows(state) {
  const rows = state.walkIns.map((w) => ({id: w.id, name: w.name, status: state.queue[w.id] || 'waiting'}));
  const waiting = rows.filter((r) => r.status === 'waiting');
  const finished = rows.filter((r) => r.status !== 'waiting');
  return [...waiting, ...finished];
}

/** Waitlist entries that may be served on this day: still waiting, the day inside the window, this barber or any barber. */
function waitingFor(entries, membershipId, dayKey) {
  return entries
    .filter((e) => e.status === 'waiting' && e.fromDay <= dayKey && dayKey <= e.toDay && (e.membershipId === null || e.membershipId === membershipId))
    .sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
}

/** For each open gap, the waitlist entries the engine would offer it to. Gaps nobody can take are left out. */
function gapOffers(gaps, match) {
  const out = [];
  for (const g of gaps) {
    const entries = match({startMs: g.startMs, endMs: g.endMs});
    if (entries.length > 0) out.push({startMs: g.startMs, endMs: g.endMs, entries});
  }
  return out;
}

module.exports = {walkInRows, waitingFor, gapOffers};
