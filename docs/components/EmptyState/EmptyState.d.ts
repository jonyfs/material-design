export interface EmptyStateProps {
  variant?: 'empty' | 'noResults' | 'error' | 'offline';
  headline?: string;
  body?: string;
  icon?: string;
  action?: {label: string; onPress?: () => void};
  secondaryAction?: {label: string; onPress?: () => void};
  compact?: boolean;
  style?: object;
}
/** What a screen shows when there is nothing to show — and which of four reasons it is. */
export declare function EmptyState(props: EmptyStateProps): import('react').JSX.Element;
