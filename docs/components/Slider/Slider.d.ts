export interface SliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  accessibilityLabel?: string;
  /** Spoken value when the number alone is not enough, e.g. "40 percent". */
  valueText?: string;
  /** Text of the value label shown while the handle is pressed or focused. Defaults to `valueText`, else the number. */
  formatValue?: (value: number) => string;
  style?: object;
}

/** Continuous slider with the Expressive bar handle: tap, drag, arrow keys and the screen-reader swipe all move it. */
export declare function Slider(props: SliderProps): import('react').JSX.Element;
