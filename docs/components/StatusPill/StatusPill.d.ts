export interface StatusPillProps {
  tone?: 'neutral' | 'success' | 'warning' | 'error' | 'info';
  label: string;
  /** Material Symbol drawn before the label. Decorative. */
  icon?: string;
  /** Replaces the accessible name; ignored when it does not contain the visible label. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function StatusPill(props: StatusPillProps): import('react').JSX.Element;
