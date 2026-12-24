export interface ButtonGroupProps {
  /** One control: a 2dp gap, full outer corners and small inner ones. */
  connected?: boolean;
  /** For every Button and ToggleButton in the group that names no `size` of its own. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** Makes the ToggleButtons with a `value` one choice: one of them (`single`) or any number (`multiple`). */
  selectionMode?: 'single' | 'multiple';
  /** The `value`s that are on. */
  selected?: string[];
  onChange?: (selected: string[]) => void;
  /** Accessible name of the group, read when `selectionMode` is set. */
  accessibilityLabel?: string;
  children?: React.ReactNode;
  style?: object;
}

export declare function ButtonGroup(props: ButtonGroupProps): import('react').JSX.Element;
