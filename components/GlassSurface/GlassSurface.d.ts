export interface GlassSurfaceProps {
  children?: React.ReactNode;
  /** Full spectral refraction edge instead of the subtle hairline. */
  prism?: boolean;
  /** Deep shadow plus a small glow, so the panel reads as hovering. */
  float?: boolean;
  /** 1–3. Offsets and shadows the panel so a stack reads as separate planes. */
  layer?: 1 | 2 | 3;
  /** Blur strength passed to the native view. Ignored by the fallback. */
  intensity?: number;
  style?: object;
}

/**
 * Translucent container with a refraction edge. Blur needs `expo-blur` or
 * `@react-native-community/blur` through the blur seam; without it the tint opacity rises to keep
 * text readable.
 */
export declare function GlassSurface(props: GlassSurfaceProps): JSX.Element;
