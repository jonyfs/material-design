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
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  onChange?: (selection: DateSelection) => void;
  onCancel?: () => void;
  onConfirm?: (selection: DateSelection) => void;
  style?: object;
}

export declare function DatePicker(props: DatePickerProps): import('react').JSX.Element;

export declare const DateRangePicker: React.FC<DatePickerProps>;
