/** Geometry, wording and tones of `DayTape`, free of React so they can be unit tested. */

export type DayTapeState = 'done' | 'current' | 'next' | 'booked' | 'break' | 'free';
/** An ISO datetime with its offset or `Z`, or epoch milliseconds. */
export type Instant = string | number;
export interface DayTapeSpan { start: Instant; end: Instant; state: DayTapeState; }

export interface Placed { state: DayTapeState; start: number; end: number; /** Share of the day before the span, 0 to 1. */ at: number; /** Share of the day the span takes, 0 to 1. */ size: number; }

export const toMs = (v: Instant): number => (typeof v === 'number' ? v : Date.parse(v));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * Places the spans on the day, in time order and cut at its edges. A span outside the day, empty, or with a time that
 * cannot be read is left out. Null when the day itself has no length: there is no tape to draw.
 */
export function placeSpans(spans: readonly DayTapeSpan[], start: Instant, end: Instant): Placed[] | null {
  const from = toMs(start), to = toMs(end);
  if (!(to > from)) return null;
  const out: Placed[] = [];
  for (const s of spans) {
    const a = Math.max(from, toMs(s.start)), b = Math.min(to, toMs(s.end));
    if (b > a) out.push({state: s.state, start: a, end: b, at: (a - from) / (to - from), size: (b - a) / (to - from)});
  }
  return out.sort((x, y) => x.start - y.start);
}

/** Where `now` is on the day, 0 to 1, or null outside it. */
export function placeNow(now: number | null, start: Instant, end: Instant): number | null {
  const from = toMs(start), to = toMs(end);
  return now !== null && now >= from && now <= to && to > from ? (now - from) / (to - from) : null;
}

/** Hour and minute on the wall clock of `timeZone`. */
function wallClock(timeZone: string): (ms: number) => {hour: number; minute: number} {
  const f = new Intl.DateTimeFormat('en-GB', {hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone});
  return (ms) => {
    const part = (type: string) => Number(f.formatToParts(ms).find((p) => p.type === type)?.value);
    return {hour: part('hour'), minute: part('minute')};
  };
}

const STEPS = [1, 2, 3, 4, 6, 12];
/** A label on the hour ("12 PM") is narrower than one with minutes ("10:30 AM"), which is what `room` is for. */
const ON_THE_HOUR = 0.75;
/** Longer than this is not a working day, and its hours are not worth walking through. */
const LONGEST = 7 * 24 * HOUR;

/**
 * The instants to label: both ends of the day, and between them the whole hours of the smallest step (1, 2, 3, 4, 6 or
 * 12) whose labels keep `room` dp from each other. The labels of the ends start at the edges and the others are centred
 * on their hour, so an hour that would touch an end gives way to it.
 */
export function pickTicks(start: Instant, end: Instant, timeZone: string, width: number, room: number): number[] {
  const from = toMs(start), to = toMs(end);
  if (!(to > from)) return [];
  const clock = wallClock(timeZone);
  const least = (room / Math.max(1, width)) * (to - from);
  const taken = (ms: number) => (clock(ms).minute === 0 ? least * ON_THE_HOUR : least);
  const ends = to - from >= taken(from) + taken(to) ? [from, to] : [from];
  const step = STEPS.find((n) => n * HOUR >= least);
  if (!step || to - from > LONGEST) return ends;

  const half = (least * ON_THE_HOUR) / 2;
  const first = from + Math.max(least, taken(from) + half), last = to - Math.max(least, taken(to) + half);
  const past = clock(from).minute * MINUTE + (from % MINUTE);
  const inner: number[] = [];
  for (let ms = from + ((HOUR - past) % HOUR); ms <= last; ms += HOUR) {
    /* When the clocks go back an hour comes twice: the second one is kept only where it has its room. */
    if (ms >= first && clock(ms).hour % step === 0 && ms - (inner.at(-1) ?? -Infinity) >= least) inner.push(ms);
  }
  return [from, ...inner, ...ends.slice(1)];
}

/** "9 AM" on the hour and "9:30 AM" off it; with `full`, always with the minutes. */
export function timeFormatter(locale: string, timeZone: string): (ms: number, full?: boolean) => string {
  const short = new Intl.DateTimeFormat(locale, {hour: 'numeric', timeZone});
  const long = new Intl.DateTimeFormat(locale, {hour: 'numeric', minute: '2-digit', timeZone});
  const clock = wallClock(timeZone);
  /* Engines disagree on the space before AM and PM (U+202F or U+0020), so a server and a browser would write two texts. */
  return (ms, full = false) => (full || clock(ms).minute !== 0 ? long : short).format(ms).replace(/[\u202f\u00a0]/g, ' ');
}

export interface DayTapeLabels {
  day: (from: string, to: string) => string;
  done: (count: number) => string;
  current: (from: string, to: string) => string;
  next: (from: string, to: string) => string;
  booked: (count: number) => string;
  break: (from: string, to: string) => string;
  free: (from: string, to: string) => string;
  now: (time: string) => string;
}
export const DAY_TAPE_LABELS: DayTapeLabels = {
  day: (from, to) => `Day from ${from} to ${to}`,
  done: (n) => `${n} done`,
  current: (from, to) => `in progress from ${from} to ${to}`,
  next: (from, to) => `next from ${from} to ${to}`,
  booked: (n) => `${n} more booked`,
  break: (from, to) => `break from ${from} to ${to}`,
  free: (from, to) => `free from ${from} to ${to}`,
  now: (time) => `Now ${time}`,
};

/**
 * What the drawing shows, in words: the day, how many are done, the one under way and the next, how many more are booked,
 * then breaks and free time in order, and the time now. A part with nothing to say is left out.
 */
export function describeDay(placed: readonly Placed[], start: Instant, end: Instant, now: number | null, time: (ms: number) => string, labels?: Partial<DayTapeLabels>): string {
  const L: DayTapeLabels = {...DAY_TAPE_LABELS};
  for (const [k, v] of Object.entries(labels ?? {})) if (typeof v === 'function') Object.assign(L, {[k]: v});
  const of = (state: DayTapeState) => placed.filter((p) => p.state === state);
  const each = (state: 'current' | 'next' | 'break' | 'free') => of(state).map((p) => L[state](time(p.start), time(p.end)));
  const count = (state: 'done' | 'booked') => (of(state).length ? [L[state](of(state).length)] : []);
  const parts = [...count('done'), ...each('current'), ...each('next'), ...count('booked'), ...each('break'), ...each('free')].filter(Boolean);
  const day = L.day(time(toMs(start)), time(toMs(end)));
  const head = parts.length ? `${day}: ${parts.join(', ')}.` : `${day}.`;
  const at = placeNow(now, start, end) === null ? '' : L.now(time(now as number));
  return at ? `${head} ${at}.` : head;
}

export type DayTapeTone = 'surface' | 'inverse';
type Roles = Record<'onSurface' | 'onSurfaceVariant' | 'primary' | 'surface' | 'inverseSurface' | 'inverseOnSurface' | 'inversePrimary', string>;

/**
 * The colours for each tone. `ink` draws every quiet state and the hours, `accent` the span to look at, `mark` the now
 * line and `gap` the hairline that keeps the line apart from the accent. An inverse surface has only three roles.
 */
export function tapeColors(colors: Roles, tone: DayTapeTone): {ink: string; accent: string; mark: string; gap: string} {
  return tone === 'inverse'
    ? {ink: colors.inverseOnSurface, accent: colors.inversePrimary, mark: colors.inverseOnSurface, gap: colors.inverseSurface}
    : {ink: colors.onSurfaceVariant, accent: colors.primary, mark: colors.onSurface, gap: colors.surface};
}
