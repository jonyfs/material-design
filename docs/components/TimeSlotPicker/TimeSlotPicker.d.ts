export interface TimeSlot { start: string; available?: boolean; }
export interface TimeSlotPickerProps {
  slots: TimeSlot[];
  selected?: string;
  onSelect?: (start: string) => void;
  /** IANA zone of the SHOP, not the device. */
  timeZone?: string;
  locale?: string;
  labels?: {morning?: string; afternoon?: string; evening?: string; none?: string};
  style?: object;
}
/** Start times grouped by part of day; taken slots stay visible and disabled. */
export declare function TimeSlotPicker(props: TimeSlotPickerProps): import('react').JSX.Element;
