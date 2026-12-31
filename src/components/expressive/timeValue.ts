/**
 * How TimePicker reads its `hour`, `minute` and `period` props. On the default 12-hour clock it used to
 * show whatever it was given: hour 13, minute 75 or NaN in the readout, no dial number selected, and with
 * period "am" neither AM nor PM pressed.
 *
 * - A numeric string ("10", " 7 ", "45.5") is read as its number, so a value from a text field or a URL works.
 *   Any other string, including "" (which `Number` would read as 0), is treated as missing.
 * - A value that is not a finite number (NaN, Infinity) is treated as missing: the defaults, 9 and 30.
 * - Otherwise it is rounded, then clamped: hour to 1-12, minute to 0-59. That is the same clamp the keyboard
 *   fields apply when a typed value is committed, so a prop and a typed value end up alike.
 * - Hour 0 is 12: on a 12-hour clock midnight and noon read 12 (a caller's `getHours() % 12`), not 1.
 * - Hour 13 is NOT read as 1 PM: that would change `period`, which the caller did not ask for.
 * - `period` is matched without case ("pm" is PM); anything else is AM.
 *
 * On the 24-hour clock (`h23`) the hour is clamped to 0-23, 0 stays 0, and `period` is not read: it is
 * derived from the hour, so a reported time can never say 15:00 AM.
 */
export type HourCycle = 'h12' | 'h23';
export const DEFAULT_HOUR = 9;
export const DEFAULT_MINUTE = 30;

/* Plain decimal only: no "", no "1e2", no "0x10", no "Infinity". */
const NUMERIC = /^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/;
const numberOf = (v: unknown): unknown => (typeof v === 'string' ? (NUMERIC.test(v) ? Number(v) : undefined) : v);

const unit = (raw: unknown, min: number, max: number, fallback: number) => {
  const v = numberOf(raw);
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
};

/* Hour 0 reads 12; anything else is clamped to 1-12 like the keyboard field. */
const hourOf = (raw: unknown) => {
  const v = numberOf(raw);
  return typeof v === 'number' && Math.round(v) === 0 ? 12 : unit(v, 1, 12, DEFAULT_HOUR);
};

export function normalizeTime(t: {hour?: unknown; minute?: unknown; period?: unknown}, hourCycle: HourCycle = 'h12'): {hour: number; minute: number; period: 'AM' | 'PM'} {
  const minute = unit(t.minute, 0, 59, DEFAULT_MINUTE);
  if (hourCycle === 'h23') {
    const hour = unit(t.hour, 0, 23, DEFAULT_HOUR);
    return {hour, minute, period: hour < 12 ? 'AM' : 'PM'};
  }
  return {
    hour: hourOf(t.hour),
    minute,
    period: typeof t.period === 'string' && t.period.toUpperCase() === 'PM' ? 'PM' : 'AM',
  };
}

/**
 * The dial tick that marks a minute: the nearest multiple of 5, with 58 and 59 wrapping to 00. A minute
 * between ticks (32, typed in keyboard mode) is kept as it is; only the dial's mark rounds.
 */
export function nearestMinuteTick(minute: number): number {
  return (Math.round(minute / 5) * 5) % 60;
}

/** A normalized time carried from one clock to the other, so switching `hourCycle` keeps the moment the user picked. */
export function convertTime(t: {hour: number; minute: number; period: string}, to: HourCycle) {
  const hour = to === 'h23' ? (t.hour % 12) + (t.period === 'PM' ? 12 : 0) : t.hour % 12;
  return normalizeTime({hour, minute: t.minute, period: t.period}, to);
}

/** Whether `hour` is one the clock can show as it is: 0 to 12 on `h12` (0 reads 12), 0 to 23 on `h23`. */
export function hourFits(hour: unknown, hourCycle: HourCycle): boolean {
  const v = numberOf(hour);
  return typeof v === 'number' && v >= 0 && v <= (hourCycle === 'h23' ? 23 : 12);
}
