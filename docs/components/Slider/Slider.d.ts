export interface SliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  accessibilityLabel?: string;
  style?: object;
}

/** Continuous slider with the Expressive bar handle. Tap-to-seek; wrap in PanResponder for native drag. */
export declare function Slider(props: SliderProps): import('react').JSX.Element;
