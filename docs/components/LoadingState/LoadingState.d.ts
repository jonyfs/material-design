export interface LoadingStateProps {
  state: 'loading' | 'error' | 'ready';
  /** Called by the Retry buttons. Without it no Retry button is drawn. */
  onRetry?: () => void;
  /** Time in ms before a loading page counts as slow. 0 turns the slow phase off. Default 8000. */
  slowAfterMs?: number;
  /** Placeholder shown while loading or slow. Default: a rectangle and three text lines. */
  skeleton?: React.ReactNode;
  /** The real content, shown when `state` is `ready`. */
  children?: React.ReactNode;
  labels?: {
    loading?: string;
    slow?: string;
    error?: string;
    ready?: string;
    /** Names the region that takes focus after Retry. Default "Page content". */
    region?: string;
    retry?: string;
    errorHeadline?: string;
    errorBody?: string;
    slowTitle?: string;
  };
  style?: object;
}

export interface ErrorStateProps {
  headline?: string;
  body?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** Tighter spacing, for a card or a section rather than a whole page. */
  compact?: boolean;
  style?: object;
}

export declare function LoadingState(props: LoadingStateProps): import('react').JSX.Element;
export declare function ErrorState(props: ErrorStateProps): import('react').JSX.Element;
