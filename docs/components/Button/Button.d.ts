export interface ButtonProps {
  /** Ascending emphasis: text < outlined < elevated < tonal < filled. */
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text';
  /** M3 Expressive sizes. 'm' is the 56dp expressive height; 's' is the 40dp baseline. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** The corner at rest: a pill (default) or the M3 square corner of the size. Both tighten while pressed. */
  shape?: 'round' | 'square';
  /** Content alignment. `start` is for full-width rows whose marks must form a column — an OAuth
   *  stack, a settings row. Centre is the default: a button sized to its content has nothing to
   *  align against. */
  align?: 'center' | 'start';
  disabled?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
  children?: React.ReactNode;
}

/** Common button, in ascending emphasis. State layer is an overlay View — RN has no pseudo-elements. */
export declare function Button(props: ButtonProps): import('react').JSX.Element;
