// Places the now line among timeline rows. Rows are {startMs} objects already sorted by start.
function merge(a, b) {
  return [...a, ...b].sort((x, y) => x.startMs - y.startMs);
}

/** Inserts a {kind: 'now'} row before the first row that starts after nowMs. Null nowMs (outside the day) adds nothing. */
function placeNow(rows, nowMs) {
  if (nowMs === null) return rows;
  const at = rows.findIndex((r) => r.startMs > nowMs);
  const now = {kind: 'now', id: 'now', startMs: nowMs};
  if (at === -1) return [...rows, now];
  return [...rows.slice(0, at), now, ...rows.slice(at)];
}

module.exports = {merge, placeNow};
