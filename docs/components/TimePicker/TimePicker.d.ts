export interface TimePickerProps {
  hour?: number;
  minute?: number;
  period?: 'AM' | 'PM';
  mode?: 'dial' | 'input';
  onChange?: (value: {hour: number; minute: number; period: string}) => void;
  style?: object;
}

export declare function TimePicker(props: TimePickerProps): import('react').JSX.Element;
