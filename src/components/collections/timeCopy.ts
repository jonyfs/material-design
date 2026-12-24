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

/** Words for a Timeline item's status, read as part of its accessible name. */
export interface TimelineLabels { inProgress: string; done: string; upcoming: string; error: string; }
export const TIMELINE_LABELS: TimelineLabels = {inProgress: 'in progress', done: 'done', upcoming: 'upcoming', error: 'error'};

/** Accessible name of a Timeline item: time, title and the status word, blanks dropped. Missing or blank label keys fall back to English. */
export function timelineItemLabel(
  e: {time?: string; title: string; status?: 'done' | 'current' | 'upcoming' | 'error'},
  labels?: Partial<TimelineLabels>,
): string {
  const L = {...TIMELINE_LABELS};
  for (const k of Object.keys(TIMELINE_LABELS) as (keyof TimelineLabels)[]) {
    const v = labels?.[k];
    if (typeof v === 'string') L[k] = v;
  }
  const st = e.status || 'done';
  const word = st === 'current' ? L.inProgress : L[st];
  return [e.time, e.title, word].filter(Boolean).join(', ');
}

export interface CountdownLabels {
  /** Announced at zero. */
  timeUp: string;
  /** Accessible name of the progress bar. */
  timeLeft: string;
  /** Announced by a count-up: `Countdown since` and `ElapsedTimer`. */
  elapsed: (minutes: number) => string;
}
export const COUNTDOWN_LABELS: CountdownLabels = {timeUp: 'Time is up', timeLeft: 'Time left', elapsed: elapsedAnnouncement};

/** The labels with the English default for each one not given. */
export function countdownLabels(labels?: Partial<CountdownLabels>): CountdownLabels {
  return {
    timeUp: labels?.timeUp ?? COUNTDOWN_LABELS.timeUp,
    timeLeft: labels?.timeLeft ?? COUNTDOWN_LABELS.timeLeft,
    elapsed: labels?.elapsed ?? COUNTDOWN_LABELS.elapsed,
  };
}

/** Text for the polite live region: the announcement for the crossed mark, the time-up words at zero, else empty. */
export function countdownLive(
  secs: number, mark: number | undefined, announce: (s: number) => string, labels?: Partial<CountdownLabels>,
): string {
  if (secs > 0) return mark != null ? announce(mark) : '';
  const v = labels?.timeUp;
  return typeof v === 'string' ? v : COUNTDOWN_LABELS.timeUp;
}

/** A usable count-up start: a finite, positive epoch-ms timestamp (0 and negatives are not real start times). */
export function validStart(start: unknown): start is number {
  return typeof start === 'number' && Number.isFinite(start) && start > 0;
}

/**
 * Count-up display for `Countdown since`: "m:ss" elapsed. Anything unusable (an unparseable start, 0, a
 * non-finite clock) reads 0:00 rather than NaN or an epoch-sized number; a start in the future reads 0:00.
 * Same shape as the countdown's "m:ss" so the `format` option behaves identically.
 */
export function elapsedClock(now: number, since: number): string {
  if (!validStart(since) || !Number.isFinite(now)) return '0:00';
  const t = Math.max(0, Math.floor((now - since) / 1000));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}
