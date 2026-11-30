export interface SpokenTextProps {
  /** What is drawn. */
  shown: string;
  /** What assistive technology says instead. Omit to expose the shown text as it is. */
  spoken?: string;
  style?: object;
}

export interface ScreenReaderOnlyProps {
  children?: React.ReactNode;
}

export declare function SpokenText(props: SpokenTextProps): import('react').JSX.Element;
/** Text nobody sees and everybody hears. A 1dp clipped box, no layout shift. */
export declare function ScreenReaderOnly(props: ScreenReaderOnlyProps): import('react').JSX.Element;
/** Alias of `ScreenReaderOnly`. */
export declare const VisuallyHidden: typeof ScreenReaderOnly;
