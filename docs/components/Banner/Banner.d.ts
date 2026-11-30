export interface BannerProps {
  tone?: 'info' | 'success' | 'warning' | 'error';
  /** Defaults by tone; `null` for none. */
  icon?: string | null;
  title?: string;
  children?: React.ReactNode;
  /** At most two are rendered. */
  actions?: {label: string; onPress?: () => void}[];
  onDismiss?: () => void;
  style?: object;
}
/** Persistent inline message about a condition that is still true. */
export declare function Banner(props: BannerProps): import('react').JSX.Element;
