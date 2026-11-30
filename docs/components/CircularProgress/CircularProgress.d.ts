export interface CircularProgressProps {
  value?: number;
  indeterminate?: boolean;
  size?: number;
  strokeWidth?: number;
  /** Determinate arc needs a drawing lib — wire react-native-svg here. Without it, determinate falls back to the spinner. */
  renderArc?: (opts: {value: number; size: number; strokeWidth: number; color: string; track: string}) => React.ReactNode;
  style?: object;
}

/** Circular progress. Spinner is dependency-free; the determinate arc requires react-native-svg or Skia. */
export declare function CircularProgress(props: CircularProgressProps): import('react').JSX.Element;
