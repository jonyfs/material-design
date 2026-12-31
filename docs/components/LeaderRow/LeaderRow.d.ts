/**
 * A label, a dotted leader and a trailing value on one line: a price on a menu board, a figure in a summary.
 *
 * The leader takes the eye from the name to its value across a wide gap. A long label wraps and the value stays whole
 * at the end, up to 60% of the row. For a row with an icon, supporting text or a control use `ListItem`.
 *
 * Assistive tech reads the row as one item, "label, value". Pressable only with `onPress`; it is then a button with at
 * least 48dp of height.
 */
export interface LeaderRowProps extends Omit<import('react-native').ViewProps, 'style' | 'children'> {
  label: string;
  /** At the end of the row, in tabular figures. Already formatted: "$24", "45 min". */
  value: string;
  onPress?: () => void;
  /** Replaces what assistive tech says for the row, "label, value". */
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the row does. Written as `aria-description` on the web. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Corner radius of the state layer and focus ring of a pressable row. Default `shape.medium`. */
  radius?: number;
  style?: object;
}

/** Label, dotted leader and trailing value on one line. Pressable only with onPress. */
export declare function LeaderRow(props: LeaderRowProps): import('react').JSX.Element;
