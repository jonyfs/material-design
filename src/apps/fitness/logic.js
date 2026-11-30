/* Pure helpers for Pulse Track (demo data only). Days are offsets from "today" (0 = today, -1 = yesterday). */

/** Consecutive active days. A streak may still be alive if today has no activity yet but yesterday does. */
function streak(days) {
  const set = new Set(days);
  let d = set.has(0) ? 0 : -1;
  let n = 0;
  while (set.has(d)) { n++; d--; }
  return n;
}

function goalPct(current, target) {
  if (!(target > 0)) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

/** Rough demo estimate: 5 kcal per minute per intensity level (1 easy, 2 steady, 3 hard). */
function kcal(minutes, intensity) { return Math.round(minutes * 5 * intensity); }

function weekTotals(workouts) {
  const out = {};
  for (const w of workouts) out[w.type] = (out[w.type] || 0) + w.minutes;
  return out;
}

/** Orders a [low, high] pair, clamps it to [min, max] and keeps at least `gap` between the ends. */
function clampRange([a, b], min, max, gap) {
  let lo = Math.max(min, Math.min(a, b));
  let hi = Math.min(max, Math.max(a, b));
  if (hi - lo < gap) { if (lo + gap <= max) hi = lo + gap; else lo = hi - gap; }
  return [Math.max(min, lo), hi];
}

module.exports = {streak, goalPct, kcal, weekTotals, clampRange};
