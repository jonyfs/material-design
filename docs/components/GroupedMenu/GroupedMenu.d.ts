export interface GroupedMenuItem { key: string; label: string; icon?: React.ReactNode; trailing?: string; disabled?: boolean; }
export interface GroupedMenuGroup {
  key: string;
  /** Visible heading, also the group's accessible name. */
  label?: string;
  /** `none`: plain actions. `single`: one choice. `multiple`: independent toggles. */
  selectionMode?: 'none' | 'single' | 'multiple';
  selected?: string[];
  items: GroupedMenuItem[];
}
export interface GroupedMenuProps {
  open?: boolean;
  groups: GroupedMenuGroup[];
  onSelectionChange?: (groupKey: string, selected: string[]) => void;
  onAction?: (itemKey: string, groupKey: string) => void;
  onDismiss?: () => void;
  /** Names the menu for assistive technology. Default "Menu". */
  labels?: { menu?: string };
  style?: object;
}

export declare function GroupedMenu(props: GroupedMenuProps): import('react').JSX.Element;
