export interface TimeSlot {
  start: string;
  available?: boolean;
  /** The choice is on its way to the server: a pulsing bar, announced as pending and busy, and pressing it does nothing. It wins over `available: false`. */
  pending?: boolean;
}
export type DayPart = 'morning' | 'afternoon' | 'evening';
export interface TimeSlotPickerProps {
  slots: TimeSlot[];
  selected?: string;
  onSelect?: (start: string) => void;
  /** IANA zone of the SHOP, not the device. */
  timeZone?: string;
  locale?: string;
  /** Drawn under that part of the day, after its times and outside the radio group's items. Return `null` for none. */
  renderFooter?: (part: DayPart) => import('react').ReactNode;
  /** When set, a taken time can be focused and pressed. */
  onPressTaken?: (start: string) => void;
  /** `follow` (default): arrows move and select. `manual`: arrows move focus; Space, Enter or a press selects. */
  selectionMode?: 'follow' | 'manual';
  /** `group` names the whole picker ("Start time"); `taken` and `pending` are added to the name of such a time, and
   *  `takenAction` ("notify me") says what pressing a taken one does, with `onPressTaken`. */
  labels?: {group?: string; morning?: string; afternoon?: string; evening?: string; none?: string; taken?: string; takenAction?: string; pending?: string};
  style?: object;
}
/** Start times grouped by part of day; taken slots stay visible, disabled unless `onPressTaken` is set. */
export declare function TimeSlotPicker(props: TimeSlotPickerProps): import('react').JSX.Element;
