// Me view model: this barber's working hours and time off, read only. Editing is an owner action in a later release.

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Working ranges of one barber per weekday, Monday first. Days with no range are left out. */
function hoursRows(slots, membershipId) {
  const out = [];
  for (const wd of WEEK_ORDER) {
    const ranges = slots
      .filter((s) => s.membershipId === membershipId && s.weekday === wd)
      .sort((a, b) => a.startMin - b.startMin)
      .map((s) => ({startMin: s.startMin, endMin: s.endMin}));
    if (ranges.length > 0) out.push({weekday: wd, day: DAY_NAMES[wd], ranges});
  }
  return out;
}

/** Time off of one barber that has not ended yet, soonest first. The reason is shown with words, not underscores. */
function timeOffRows(rows, membershipId, nowMs) {
  return rows
    .filter((t) => t.membershipId === membershipId && t.endMs > nowMs)
    .sort((a, b) => a.startMs - b.startMs || (a.id < b.id ? -1 : 1))
    .map((t) => ({id: t.id, startMs: t.startMs, endMs: t.endMs, reason: String(t.reason).replace(/_/g, ' ')}));
}

/** "09:00" from minutes of the day. */
function clock(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

module.exports = {hoursRows, timeOffRows, clock};
