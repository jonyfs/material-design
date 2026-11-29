/** Pure wording helpers for time-based components, kept free of React so they can be unit tested. */

const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);

/** Spoken remaining time: whole minutes from 60s up ("1 minute left", "2 minutes left"), else seconds. */
export function remainingAnnouncement(secondsLeft: number): string {
  const s = Math.max(0, Math.round(secondsLeft));
  if (s >= 60) return plural(Math.floor(s / 60), 'minute', 'minutes') + ' left';
  return plural(s, 'second', 'seconds') + ' left';
}

/** Spoken elapsed time, e.g. "5 minutes elapsed". */
export function elapsedAnnouncement(minutes: number): string {
  return plural(Math.max(0, Math.floor(minutes)), 'minute', 'minutes') + ' elapsed';
}

/** Elapsed minutes rounded down to a multiple of `every`, so the announcement changes once per interval. */
export function elapsedMark(minutes: number, every: number): number {
  const m = Math.max(0, Math.floor(minutes));
  return every > 0 ? m - (m % every) : m;
}
