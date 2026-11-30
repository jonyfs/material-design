export interface CountdownProps {
  endsAt: string | number;
  duration?: number;
  format?: (mmss: string) => string;
  /** Seconds-left marks at which the polite live region speaks. Default [60, 10]. */
  announceAt?: number[];
  announce?: (secondsLeft: number) => string;
  warnBelow?: number;
  onExpired?: () => void;
  icon?: string | null;
  style?: object;
}
export interface ElapsedTimerProps { since: string | number; format?: (minutes: number) => string; announceEvery?: number; style?: object; }
/** Time running out, announced at thresholds rather than every second. */
export declare function Countdown(props: CountdownProps): import('react').JSX.Element;
/** Time elapsed in whole minutes, announced every N minutes. */
export declare function ElapsedTimer(props: ElapsedTimerProps): import('react').JSX.Element;
