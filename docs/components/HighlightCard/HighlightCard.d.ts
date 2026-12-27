export interface HighlightAction {
  label: string;
  onPress?: () => void;
  /** Symbol name, drawn before the label. */
  icon?: string;
  /** Default: `filled` for the first action, `outlined` for the others. */
  variant?: 'filled' | 'outlined' | 'text';
  disabled?: boolean;
  /** When the label alone does not say what it acts on. It has to contain the label. */
  accessibilityLabel?: string;
}

export interface HighlightCardProps {
  /** What this is: "Next", "Arrived at 10:24". The heading of the block. */
  overline: string;
  /** At the end of the first line, in the accent: "in 12 min", or a node such as a `Countdown`. */
  meta?: import('react').ReactNode;
  /** The largest text: a time, an amount. One line. */
  headline?: string;
  title?: string;
  /** Lines under the title. */
  supporting?: string[];
  /** The slot, between the supporting and the footer lines. */
  children?: import('react').ReactNode;
  /** Quieter lines under the slot. */
  footer?: string[];
  /** Something about the data itself, with a way out. */
  notice?: { text: string; icon?: string; action?: { label: string; onPress: () => void } };
  actions?: HighlightAction[];
  /** Still placeholders with the height of the content. */
  loading?: boolean;
  /** Spoken while loading. Default "Loading". */
  loadingLabel?: string;
  /** Level of the overline as a heading on the web. Default 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  style?: object;
}

/** The one thing that matters on a screen now, on `inverseSurface`. What is put inside is drawn for that surface too. */
export declare function HighlightCard(props: HighlightCardProps): import('react').JSX.Element;
