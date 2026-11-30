export interface GlassSurfaceProps {
  children?: React.ReactNode;
  /** Full spectral refraction edge instead of the subtle hairline. */
  prism?: boolean;
  /** Deep shadow (`elevation.level3`, a black shadow in every theme) so the panel reads as hovering. No glow is drawn. */
  float?: boolean;
  /** 1–3. Offsets and shadows the panel so a stack reads as separate planes. */
  layer?: 1 | 2 | 3;
  /** 0–100. More blur and a more transparent tint; the tint opacity is floored so text keeps 4.5:1 contrast. Drives the blur and the tint. */
  intensity?: number;
  style?: object;
}

/**
 * Translucent container with a refraction edge. On web the blur is a CSS `backdrop-filter`. On native
 * a real blur needs `expo-blur` or `@react-native-community/blur` through the blur seam; without it
 * only the tint shows, and its opacity is floored so text stays readable.
 */
export declare function GlassSurface(props: GlassSurfaceProps): import('react').JSX.Element;
