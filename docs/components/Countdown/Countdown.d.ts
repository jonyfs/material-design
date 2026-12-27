export interface CountdownLabels {
  /** Announced at zero. Default "Time is up". */
  timeUp: string;
  /** Accessible name of the progress bar. Default "Time left". */
  timeLeft: string;
  /** Announced by a count-up. Default "N minutes elapsed". */
  elapsed: (minutes: number) => string;
}
export interface CountdownProps {
  /** ISO datetime or epoch ms the countdown ends at. Mutually exclusive with `since`. */
  endsAt?: string | number;
  /** ISO datetime or epoch ms to count up from. Mutually exclusive with `endsAt`. */
  since?: string | number;
  duration?: number;
  format?: (mmss: string) => string;
  /** Seconds-left marks at which the polite live region speaks. Default [60, 10]. */
  announceAt?: number[];
  announce?: (secondsLeft: number) => string;
  warnBelow?: number;
  labels?: Partial<CountdownLabels>;
  onExpired?: () => void;
  icon?: string | null;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  style?: object;
}
export interface ElapsedTimerProps {
  since: string | number;
  format?: (minutes: number) => string;
  /** Minutes between announcements. Default 5. */
  announceEvery?: number;
  labels?: Partial<Pick<CountdownLabels, 'elapsed'>>;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  style?: object;
}
/** Time running out, announced at thresholds rather than every second. */
export declare function Countdown(props: CountdownProps): import('react').JSX.Element;
/** Time elapsed in whole minutes, announced every N minutes. */
export declare function ElapsedTimer(props: ElapsedTimerProps): import('react').JSX.Element;
