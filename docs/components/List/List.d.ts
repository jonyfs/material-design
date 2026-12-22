/** Extra accessibility and test props (`testID`, `aria-*`, ...) are forwarded to the container. */
export interface ListProps { children?: React.ReactNode; style?: object; testID?: string; accessibilityLabel?: string; }
export interface ListItemProps {
  headline: string;
  /** Short text above the headline, for a category or a status. */
  overline?: string;
  supporting?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Fades the content and turns `onPress` off. */
  disabled?: boolean;
  /** The chosen row. Announced as pressed on a pressable row, current on a static one, selected with a `role` that takes it. */
  selected?: boolean;
  /** Accessible name. Defaults to the row's content. */
  accessibilityLabel?: string;
  /** Web alias for `accessibilityLabel`. */
  'aria-label'?: string;
  /** Spoken after the name. Written as `aria-description` on the web. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Forwarded to the row, along with any other accessibility prop. */
  testID?: string;
  style?: object;
}

/** Vertical list container. Row height follows line count; supporting text clamps via numberOfLines. */
export declare function List(props: ListProps): import('react').JSX.Element;
/** One list row: leading slot, headline + supporting, trailing slot. Pressable only with onPress. */
export declare function ListItem(props: ListItemProps): import('react').JSX.Element;
