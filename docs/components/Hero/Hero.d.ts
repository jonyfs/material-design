/**
 * The bold opening area of a brand: a tonal container, generated art behind, your content on top.
 *
 * The art is shapes, gradients and lines only, no photo and no external file. Its colours are the roles of the theme
 * around it, so a brand's seed colour reaches it through `ThemeProvider`. `kind` picks the composition and `shapes`
 * the `MaterialShape`s in it. The art is hidden from assistive tech; color your own content with `onPrimaryContainer`.
 *
 * It opens a screen. For the one thing that matters now use `HighlightCard`, for anything else `Card`.
 */
export type HeroKind = 'masthead' | 'numerals' | 'monogram' | 'greeting' | 'shelf' | 'collage';

export interface HeroProps {
  /**
   * The composition: a striped band (`masthead`), a gradient (`numerals`), double rules (`monogram`), a cluster in one
   * corner (`greeting`), a grid (`shelf`) or scattered shapes (`collage`).
   */
  kind: HeroKind;
  /** `MaterialShape` names, up to five. A missing one is a circle. */
  shapes: string[];
  /** Sits at the bottom of the area. */
  children?: import('react').ReactNode;
  minHeight?: number;
  style?: object;
}

/** The opening area of a brand: tonal container, generated art behind, content on top. */
export declare function Hero(props: HeroProps): import('react').JSX.Element;
