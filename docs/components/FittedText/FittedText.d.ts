export interface FittedTextProps {
  /** The text to draw. One line only. */
  children: string;
  /** Typescale roles, largest first. Default: displaySmall, headlineLarge, headlineMedium, headlineSmall, titleLarge. */
  roles?: string[];
  /** The last role to step down to; the ladder stops here (inclusive) and truncates beyond it. */
  minRole?: string;
  /** Extra multiplier applied to the type scale. Leave at 1 on device. */
  fontScale?: number;
  /** Color and alignment overrides. Defaults to the `onSurface` color. */
  style?: object;
}

export declare function FittedText(props: FittedTextProps): import('react').JSX.Element;
