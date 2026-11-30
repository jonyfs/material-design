export interface DateSelection { start: string | null; end: string | null; }

export interface DatePickerLabels {
  card: string;
  empty: string;
  previousMonth: string;
  nextMonth: string;
  toKeyboard: string;
  toCalendar: string;
  input: string;
  inputPlaceholder: string;
  /** Help text under the typed-entry field. Defaults to `inputPlaceholder`. */
  inputSupporting?: string;
  /** Error under the typed-entry field when the text is not a real date. */
  invalid: string;
  cancel: string;
  confirm: string;
}

export interface DatePickerProps {
  value?: string | Date;
  rangeEnd?: string | Date;
  range?: boolean;
  mode?: 'calendar' | 'input';
  month?: number;
  year?: number;
  locale?: string;
  firstDayOfWeek?: number;
  labels?: Partial<DatePickerLabels>;
  /** Forces the typed-entry field into its error state, for a rule the picker cannot know (out of range, already booked). */
  error?: boolean;
  /** Error text under the field. Defaults to `labels.invalid`. */
  errorText?: string;
  /** Called once, with the typed text, when it becomes a full-length date that is not a real one. */
  onInvalid?: (text: string) => void;
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  onChange?: (selection: DateSelection) => void;
  onCancel?: () => void;
  onConfirm?: (selection: DateSelection) => void;
  style?: object;
}

export declare function DatePicker(props: DatePickerProps): import('react').JSX.Element;

export declare const DateRangePicker: React.FC<DatePickerProps>;
