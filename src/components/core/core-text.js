/* Pure text helpers for Avatar and Badge. No React or RN imports, so node:test can load them. */

/** Two letters: first and last word. A single word gives one letter rather than two from the same word. */
export function initialsFor(name = '') {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '';
  const pick = (s) => Array.from(s)[0] || '';
  return (w.length === 1 ? pick(w[0]) : pick(w[0]) + pick(w[w.length - 1])).toUpperCase();
}

/** What a Badge draws. A number above `max` becomes "max+", and so does a string of digits ("1204"), which
 *  would otherwise grow the pill past its layout; any other text is shown as given. */
export function badgeText(count, max = 999) {
  const n = typeof count === 'string' && /^\s*\d+\s*$/.test(count) ? Number(count) : count;
  return typeof n === 'number' && n > max ? `${max}+` : String(count);
}

/** What a Badge announces: the real count, never the capped one, followed by what it counts. */
export function badgeAnnouncement(count, label) {
  return label ? `${count} ${label}` : String(count);
}

/** Accessible name of an Avatar: the person, or `fallback` ("Account"), plus presence. `statusLabel` is the spoken
 *  word for the status (a translated "busy"); without it the status key itself is read. */
export function avatarName(name, status, {statusLabel, fallback = 'Account'} = {}) {
  const base = String(name || '').trim() || fallback;
  return status ? `${base}, ${statusLabel || status}` : base;
}

/** Spoken name of an AvatarGroup's "+N" overflow. "+3" read aloud is "plus three", which names a number, not people. */
export function moreLabel(n) {
  return `and ${n} more`;
}

/** Accessible name of an AvatarGroup. */
export function peopleLabel(n) {
  return `${n} ${n === 1 ? 'person' : 'people'}`;
}
