/* Pure text helpers for Avatar and Badge. No React or RN imports, so node:test can load them. */

/** Two letters: first and last word. A single word gives one letter rather than two from the same word. */
export function initialsFor(name = '') {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '';
  const pick = (s) => Array.from(s)[0] || '';
  return (w.length === 1 ? pick(w[0]) : pick(w[0]) + pick(w[w.length - 1])).toUpperCase();
}

/** What a Badge draws. A number above `max` becomes "max+"; anything else is shown as given. */
export function badgeText(count, max = 999) {
  return typeof count === 'number' && count > max ? `${max}+` : String(count);
}

/** What a Badge announces: the real count, never the capped one, followed by what it counts. */
export function badgeAnnouncement(count, label) {
  return label ? `${count} ${label}` : String(count);
}

/** Accessible name of an Avatar: the person, or "Account", plus presence. */
export function avatarName(name, status) {
  const base = String(name || '').trim() || 'Account';
  return status ? `${base}, ${status}` : base;
}

/** Accessible name of an AvatarGroup. */
export function peopleLabel(n) {
  return `${n} ${n === 1 ? 'person' : 'people'}`;
}
