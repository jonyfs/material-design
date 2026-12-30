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
  /** Error under the typed-entry field when `isDayDisabled` blocks the date and gives no reason. */
  unavailable?: string;
  cancel: string;
  confirm: string;
}

export interface DatePickerProps {
  value?: string | Date;
  rangeEnd?: string | Date;
  /** The day marked as today. Defaults to the device's date. For another time zone pass `YYYY-MM-DD`: a `Date` is read in the device's zone. A string that is not a real date is ignored. */
  today?: string | Date;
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
  /** Truthy disables the day; a string is the reason. A blocked typed date shows it as the error and does not reach `onChange`. */
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  /** In `mode="input"`, typed text that stops being a whole real date reports `start: null` (a range keeps its `end`). */
  onChange?: (selection: DateSelection) => void;
  /** The user moved the calendar to another month. `month` is 0 to 11, as the prop. Not called on mount or on prop changes. */
  onMonthChange?: (year: number, month: number) => void;
  onCancel?: () => void;
  onConfirm?: (selection: DateSelection) => void;
  style?: object;
}

export declare function DatePicker(props: DatePickerProps): import('react').JSX.Element;

export declare const DateRangePicker: React.FC<DatePickerProps>;
