export interface TimePickerLabels {
  card: string;
  hour: string;
  minute: string;
  selectHour: string;
  selectMinute: string;
  unitButton: (label: string, value: string) => string;
  dialNumber: (label: string, value: string) => string;
  am: string;
  pm: string;
  toKeyboard: string;
  toDial: string;
  cancel: string;
  confirm: string;
}

export interface TimePickerProps {
  /** 1-12 on the 12-hour clock, 0-23 on the 24-hour one. */
  hour?: number;
  minute?: number;
  /** Ignored when `hourCycle` is `h23`. */
  period?: 'AM' | 'PM';
  mode?: 'dial' | 'input';
  /** `h12` (default) shows AM/PM; `h23` is the 24-hour clock. */
  hourCycle?: 'h12' | 'h23';
  labels?: Partial<TimePickerLabels>;
  onChange?: (value: {hour: number; minute: number; period: string}) => void;
  onCancel?: () => void;
  /**
   * The source of truth for the chosen time: the normalized value shown when OK is pressed (hour 1-12, or 0-23
   * with `h23`; minute 0-59; AM or PM). With `h23` the hour is already the 24-hour one and `period` only says which
   * half of the day it falls in, so do not add 12 for PM. `onChange` reports the same shape.
   */
  onConfirm?: (value: {hour: number; minute: number; period: string}) => void;
  style?: object;
}

export declare function TimePicker(props: TimePickerProps): import('react').JSX.Element;
