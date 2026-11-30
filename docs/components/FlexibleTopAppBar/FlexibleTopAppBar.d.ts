export interface FlexibleTopAppBarProps {
  variant?: 'medium' | 'large';
  title: string;
  /** Vertical scroll offset of the content under the bar, in dp. 0 is fully expanded. */
  scrollOffset?: number;
  /** Usually a navigation IconButton. */
  leading?: React.ReactNode;
  /** Action IconButtons. */
  trailing?: React.ReactNode;
  style?: object;
}

export declare function FlexibleTopAppBar(props: FlexibleTopAppBarProps): import('react').JSX.Element;
export declare function MediumFlexibleTopAppBar(props: Omit<FlexibleTopAppBarProps, 'variant'>): import('react').JSX.Element;
export declare function LargeFlexibleTopAppBar(props: Omit<FlexibleTopAppBarProps, 'variant'>): import('react').JSX.Element;
