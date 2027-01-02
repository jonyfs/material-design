interface ImageBaseProps {
  /** A URL or data URI, or a bundled asset from `require()` (a number, or on the web an object with a `uri`). Without one the fallback is drawn. */
  src?: string | number | {uri: string; width?: number; height?: number} | undefined;
  /** A corner of the theme's shape scale. `full` on a square is a circle. Default `medium`. */
  shape?: 'none' | 'extraSmall' | 'small' | 'medium' | 'large' | 'largeIncreased' | 'extraLarge' | 'extraLargeIncreased' | 'extraExtraLarge' | 'full';
  /** Width divided by height. Default 1. */
  aspectRatio?: number;
  /** `cover` (default) fills the box and crops; `contain` shows all of it, for a logo or a QR code. */
  resizeMode?: 'cover' | 'contain';
  /** Replaces the broken image mark. It is part of the image, so keep it free of controls. */
  fallback?: React.ReactNode;
  onLoad?: (() => void) | undefined;
  onError?: (() => void) | undefined;
  style?: object;
}
export type ImageProps = ImageBaseProps & (
  | {
    /** What the picture shows, for a screen reader. */
    accessibilityLabel: string;
    decorative?: false | undefined;
  }
  | {
    /** Says nothing the text around it does not, so it is hidden from assistive tech. */
    decorative: true;
    accessibilityLabel?: string | undefined;
  }
);
/** A picture in a theme shape at a fixed aspect ratio, with a loading placeholder and an error fallback. */
export declare function Image(props: ImageProps): import('react').JSX.Element;
