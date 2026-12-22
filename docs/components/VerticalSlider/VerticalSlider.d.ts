export interface VerticalSliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Track length in dp. */
  height?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  /** Required name: a slider with no name is announced as just "slider". */
  accessibilityLabel: string;
  /** Spoken value when the number alone is not enough, e.g. "40 percent". */
  valueText?: string;
  /** Text of the value label shown while the handle is pressed or focused. Defaults to `valueText`, else the number. */
  formatValue?: (value: number) => string;
  style?: object;
}

export declare function VerticalSlider(props: VerticalSliderProps): import('react').JSX.Element;
