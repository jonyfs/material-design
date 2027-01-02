export interface IconButtonProps {
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  icon?: React.ReactNode;
  /** Shown instead of `icon` while selected. */
  selectedIcon?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
  /** Whether what this button opens is open: `aria-expanded` on the web. Leave it out on a button that opens nothing. */
  expanded?: boolean;
  /** What the button opens: `aria-haspopup` on the web. A device has no equivalent. */
  hasPopup?: 'menu' | 'listbox' | 'dialog';
  /** A size name (32, 40, 56, 96 or 136dp, with 20, 24, 24, 32 or 40dp icons) or any number of dp. 40 by default.
   *  The touch target is extended to 48dp with hitSlop regardless. */
  size?: number | 'xs' | 's' | 'm' | 'l' | 'xl';
  onPress?: () => void;
  /** Required — RN announces nothing for an unlabelled icon button. */
  accessibilityLabel: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
}

/** A single-icon action in a 40dp target, touch-extended to 48dp. */
export declare function IconButton(props: IconButtonProps): import('react').JSX.Element;
