/* Pure playback, queue, search and download logic for Echo Cast. */
function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const ss = String(r).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

function skip(position, delta, duration) { return Math.min(duration, Math.max(0, position + delta)); }

/** One second of playback at `speed`. */
function tick(position, duration, speed) {
  const p = Math.min(duration, position + speed);
  return {position: p, ended: p >= duration};
}

function nextInQueue(queue, currentId) {
  const i = queue.indexOf(currentId);
  if (i === -1) return queue.length ? queue[0] : null;
  return i + 1 < queue.length ? queue[i + 1] : null;
}

function toggleIn(list, id) { return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; }

function filterEpisodes(eps, {query = '', topics = []} = {}) {
  const q = query.trim().toLowerCase();
  return eps.filter((e) => (!q || e.title.toLowerCase().includes(q) || e.show.toLowerCase().includes(q))
    && (!topics.length || topics.includes(e.topic)));
}

/** Advances every queued or running download by 25 points. */
function stepDownloads(dl) {
  const out = {};
  for (const [id, d] of Object.entries(dl)) {
    if (d.status === 'done') { out[id] = d; continue; }
    const progress = Math.min(100, d.progress + 25);
    out[id] = {status: progress >= 100 ? 'done' : 'downloading', progress};
  }
  return out;
}

function storageUsed(dl, sizes) {
  return Object.entries(dl).reduce((n, [id, d]) => n + (d.status === 'done' ? sizes[id] || 0 : 0), 0);
}

module.exports = {formatTime, skip, tick, nextInQueue, toggleIn, filterEpisodes, stepDownloads, storageUsed};
