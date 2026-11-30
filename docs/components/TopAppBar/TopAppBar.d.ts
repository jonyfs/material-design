export interface TopAppBarProps {
  /** `small`/`center` are 64dp with an inline title; `medium` 112dp and `large` 152dp stack it. */
  variant?: 'small' | 'center' | 'medium' | 'large';
  title?: string;
  /** Usually a navigation IconButton — back or menu. */
  leading?: React.ReactNode;
  /** Action IconButtons, right-aligned. */
  trailing?: React.ReactNode;
  /** Content has scrolled under the bar: takes `surfaceContainer` instead of `surface`. */
  scrolled?: boolean;
  style?: object;
}

export declare function TopAppBar(props: TopAppBarProps): import('react').JSX.Element;
