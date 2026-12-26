export type DayTapeState = 'done' | 'current' | 'next' | 'booked' | 'break' | 'free';

export interface DayTapeSpan { start: string | number; end: string | number; state: DayTapeState; }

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

export interface DayTapeProps {
  /** When the day opens: an ISO datetime with its offset or `Z`, or epoch milliseconds. */
  start: string | number;
  end: string | number;
  /** In any order. A span is cut at the edges of the day. */
  spans: DayTapeSpan[];
  /** IANA zone of the place, e.g. "Europe/Paris". */
  timeZone: string;
  /** BCP 47 locale for the hours, e.g. "en-GB". */
  locale: string;
  /** `inverse` for a tape on an `inverseSurface`. */
  tone?: 'surface' | 'inverse';
  /** The line for the current time, drawn only while the day is open. Default true. */
  showNow?: boolean;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  /** Writes an hour of the scale and a time of the summary. */
  formatTime?: (ms: number, where: 'scale' | 'summary') => string;
  /** The words of the summary. A function that returns '' drops its part. */
  labels?: Partial<DayTapeLabels>;
  /** Replaces the whole summary. */
  accessibilityLabel?: string;
  style?: object;
}

/** One working day to scale: done, current, next, booked, breaks, free gaps and a now line. One image, one sentence, nothing to press. */
export declare function DayTape(props: DayTapeProps): import('react').JSX.Element | null;
