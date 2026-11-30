export interface MenuOption { key: string; label: string; icon?: React.ReactNode; trailing?: string; disabled?: boolean; divider?: boolean; }
export interface MenuProps {
  open?: boolean;
  options?: MenuOption[];
  onSelect?: (key: string) => void;
  style?: object;
}

/** Menu surface (not the anchoring — render in a Modal or inline). Rounded, elevated, scrollable. */
export declare function Menu(props: MenuProps): import('react').JSX.Element;
