export interface CardProps {
  variant?: 'elevated' | 'filled' | 'outlined';
  /** Makes the card a Pressable; elevated cards drop to level0 while pressed. */
  onPress?: () => void;
  /**
   * Clip children to the card's radius — needed for edge-to-edge media. Costs a wrapper View,
   * because on iOS `overflow: 'hidden'` and `shadow*` on the same View cancel out.
   */
  clip?: boolean;
  /**
   * Edge-to-edge content above the children, such as a header image. It runs to the card's edges and
   * is clipped to its corners, while the children keep their 16dp padding. Implies `clip`;
   * `null`, `undefined` and `false` mean no media.
   */
  media?: React.ReactNode;
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the card does. Reaches the pressable and the static view; the web gets `aria-description`. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
  children?: React.ReactNode;
}

/** Surface container for related content — elevated, filled or outlined. */
export declare function Card(props: CardProps): import('react').JSX.Element;
