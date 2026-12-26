export interface SnackbarProps {
  open?: boolean;
  children?: React.ReactNode;
  /** What iOS speaks in place of the children's text. Needed when they hold anything but strings, numbers and `Text`. */
  announcement?: string | undefined;
  /** One action only — a second decision under a timer is a dialog, not a snackbar. */
  action?: {label: string; onPress?: () => void};
  showClose?: boolean;
  onDismiss?: () => void;
  /** Declares that the text wrapped: the action drops to its own row and the height goes 48→68. */
  multiline?: boolean;
  /** Sit in the layout rather than pinned to the bottom — for previews and embedded use. */
  inline?: boolean;
  style?: object;
}

export declare function Snackbar(props: SnackbarProps): import('react').JSX.Element;
