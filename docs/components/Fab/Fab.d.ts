export interface FabProps {
  variant?: 'surface' | 'primary' | 'secondary' | 'tertiary';
  size?: 'small' | 'medium' | 'large';
  icon?: React.ReactNode;
  /** Renders the extended FAB — wider, with a label beside the icon. */
  label?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
}

/** Floating action button. RN has no position:fixed — see the prompt for placement. */
export declare function Fab(props: FabProps): import('react').JSX.Element;
