export interface NowBarProps {
  open?: boolean;
  /** What state this is: "Now", "Today 10:30". Also names the region, unless `regionLabel` does. */
  label: string;
  /** Who or what it is about. */
  title: string;
  /** Any short text after the title. Takes the place of the elapsed time. */
  detail?: string;
  /** When it started, an ISO datetime or epoch ms: shows the minutes since then. */
  since?: string | number;
  /** Writes the elapsed minutes. Default: "16 min". */
  formatElapsed?: (minutes: number) => string;
  /** Symbol name, before the label. */
  icon?: string;
  /** Opens the job. Without it the text is only text. */
  onPress?: () => void;
  action?: { label: string; onPress: () => void; icon?: string; accessibilityLabel?: string };
  /** Replaces the spoken name of the text. It has to contain what is drawn. */
  accessibilityLabel?: string;
  regionLabel?: string;
  /** Space for the system's home indicator, when no navigation bar is under it. */
  bottomInset?: number;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  style?: object;
}

/** What is in progress, on every screen: a thin bar above the bottom navigation, with one tonal action. */
export declare function NowBar(props: NowBarProps): import('react').JSX.Element | null;
