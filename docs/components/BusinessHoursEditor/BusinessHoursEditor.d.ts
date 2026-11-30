export interface Interval { start: string; end: string; }
export interface DayHours { open: boolean; intervals: Interval[]; }
export interface BusinessHoursEditorProps {
  /** Seven entries, Monday first unless `weekdays` reorders them. */
  value: DayHours[];
  onChange?: (v: DayHours[]) => void;
  weekdays?: string[];
  labels?: {closed?: string; addBreak?: string; copy?: string; endsBefore?: string; overlaps?: string; invalid?: string};
  style?: object;
}
/** Opening hours per weekday as intervals, with breaks and "copy to weekdays". */
export declare function BusinessHoursEditor(props: BusinessHoursEditorProps): import('react').JSX.Element;
/** Per-interval problem codes, shareable with the server. */
export declare function validateDay(day: DayHours): (null | 'invalid' | 'endsBefore' | 'overlaps')[];
