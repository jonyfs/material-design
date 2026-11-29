/**
 * The SVG seam. Three components draw paths that layout cannot express (MaterialShape,
 * LinearWavyProgress, LoadingIndicator), so they depend on `react-native-svg`, which also runs on
 * the web through react-native-web.
 */
export {
  default as Svg,
  default,
  Path,
  Circle,
  Line,
  Rect,
  G,
  Defs,
  LinearGradient,
  Stop,
  ClipPath,
} from 'react-native-svg';

/** Kept for API compatibility with the original preview seam; always false now. */
export const isPreviewSvg = false;
