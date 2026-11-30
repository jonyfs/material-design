export interface LinearWavyProgressProps {
  /** 0–1 for determinate. Omit for the indeterminate form. */
  value?: number;
  amplitude?: number;
  wavelength?: number;
  thickness?: number;
  width?: number;
  style?: object;
}

export interface CircularWavyProgressProps {
  /** 0–1 for determinate. Omit for the indeterminate form. */
  value?: number;
  size?: number;
  amplitude?: number;
  lobes?: number;
  thickness?: number;
  style?: object;
}

/**
 * Linear wavy progress. The active track is a sine wave that scrolls while the process runs and
 * FLATTENS as the bar completes — that flattening is the arrival cue and the reason to use this over
 * the plain indicator. Takes `react-native-svg` through the SVG seam.
 */
export declare function LinearWavyProgress(props: LinearWavyProgressProps): import('react').JSX.Element;

/** A scalloped ring whose wave flattens as it fills. */
export declare function CircularWavyProgress(props: CircularWavyProgressProps): import('react').JSX.Element;
