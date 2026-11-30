export interface StaffMember { id: string; name: string; src?: string; role?: string; unavailable?: string; }
export interface StaffPickerProps {
  staff: StaffMember[];
  /** `null` is "Anyone available". */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  lastStaffId?: string;
  anyLabel?: string;
  labels?: {firstFree?: string; yourLast?: string};
  style?: object;
}
/** "Anyone" plus each professional; the client's last barber is marked, not moved. */
export declare function StaffPicker(props: StaffPickerProps): import('react').JSX.Element;
