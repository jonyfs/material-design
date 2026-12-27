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

/* The container roles an Avatar can be asked for, each with the on-colour M3 pairs it with. */
const AVATAR_ON = {
  primary: 'onPrimary',
  secondary: 'onSecondary',
  tertiary: 'onTertiary',
  error: 'onError',
  primaryContainer: 'onPrimaryContainer',
  secondaryContainer: 'onSecondaryContainer',
  tertiaryContainer: 'onTertiaryContainer',
  errorContainer: 'onErrorContainer',
  surfaceContainerHighest: 'onSurfaceVariant',
};

/** @typedef {keyof typeof AVATAR_ON} AvatarColor */
export const AVATAR_COLORS = /** @type {AvatarColor[]} */ (Object.keys(AVATAR_ON));

/**
 * `[background role, text role]` for an Avatar `color`, or undefined when there is none or it is not one of the roles.
 * @param {string | undefined} color
 * @returns {[AvatarColor, typeof AVATAR_ON[AvatarColor]] | undefined}
 */
export function avatarRoles(color) {
  if (!color || !Object.hasOwn(AVATAR_ON, color)) return undefined;
  const role = /** @type {AvatarColor} */ (color);
  return [role, AVATAR_ON[role]];
}

/**
 * How much to scale a box of half size `halfW` x `halfH`, centred on a shape, so that its edges
 * stay inside the outline. Initials that run past the fill are drawn in the on-colour over whatever is behind.
 * Units are the shape's own (-1 to 1).
 * @param {number[][]} points
 * @param {number} halfW
 * @param {number} halfH
 * @returns {number}
 */
export function contentScale(points, halfW, halfH) {
  const inside = (/** @type {number} */ x, /** @type {number} */ y) => {
    let hit = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax = 0, ay = 0] = points[i] ?? [];
      const [bx = 0, by = 0] = points[j] ?? [];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  };
  /* Points all along the edges, not only the corners: a star has notches that fall between them. */
  const probes = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].flatMap((t) => [[t, 1], [t, -1], [1, t], [-1, t]]);
  let k = 1;
  while (k > 0.3 && !probes.every(([x = 0, y = 0]) => inside(x * halfW * k * 0.999, y * halfH * k * 0.999))) k -= 0.02;
  return k;
}

/**
 * `contentScale` for what an Avatar draws in a shape. The initials box is as wide as the widest capitals ("WM"), or
 * a full `em` per glyph and taller for full-width scripts (CJK, kana, Hangul), and `em` is the font size in the
 * shape's units; an icon takes a square box.
 * @param {number[][]} points
 * @param {string} letters
 * @param {number} em
 * @returns {number}
 */
export function avatarFit(points, letters, em) {
  const glyphs = Array.from(letters).length;
  if (!glyphs) return contentScale(points, 0.5, 0.5);
  const full = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60\u{20000}-\u{3fffd}]/u.test(letters);
  const halfW = glyphs > 1 ? (full ? 1 : 0.9) : 0.5;
  return contentScale(points, halfW * em, (full ? 0.46 : 0.36) * em);
}
