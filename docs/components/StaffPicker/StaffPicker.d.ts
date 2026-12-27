export interface StaffMember { id: string; name: string; src?: string; role?: string; unavailable?: string; }
export interface StaffPickerProps {
  staff: StaffMember[];
  /** `null` is "Anyone available". */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  lastStaffId?: string;
  /** Offer "Anyone" as the first choice. With `false`, `selected={null}` means nobody is picked yet. Default `true`. */
  allowAny?: boolean;
  anyLabel?: string;
  /** `group` names the row when it takes focus: `allowAny` false, everyone off and the row overflowing. */
  labels?: {firstFree?: string; yourLast?: string; group?: string};
  style?: object;
}
/** Each professional, after "Anyone" unless `allowAny` is false; the client's last barber is marked, not moved. */
export declare function StaffPicker(props: StaffPickerProps): import('react').JSX.Element;
