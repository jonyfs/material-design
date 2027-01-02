export interface TopAppBarProps {
  /** `small`/`center` are 64dp with an inline title; `medium` 112dp and `large` 152dp stack it. */
  variant?: 'small' | 'center' | 'medium' | 'large';
  title?: string;
  /** The title's heading level on the web, 1 by default. Lower it when the screen has its own page heading. A device announces a heading without a level. */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Usually a navigation IconButton — back or menu. */
  leading?: React.ReactNode;
  /** Action IconButtons, right-aligned. */
  trailing?: React.ReactNode;
  /** Content has scrolled under the bar: takes `surfaceContainer` instead of `surface`. */
  scrolled?: boolean;
  style?: object;
}

export declare function TopAppBar(props: TopAppBarProps): import('react').JSX.Element;
