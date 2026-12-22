export interface FabMenuItem { key: string; label: string; icon: React.ReactNode; onPress?: () => void; }

export interface FabMenuProps {
  items?: FabMenuItem[];
  open?: boolean;
  /** Glyph of the trigger while closed. Defaults to `add`. */
  icon?: React.ReactNode;
  /** Glyph while open. Defaults to `icon` turned 45 degrees. */
  closeIcon?: React.ReactNode;
  /** The trigger, Escape or Android's back asked for the other state. */
  onToggle?: () => void;
  /** Accessible name of the trigger and of the menu, the same open and closed. */
  openLabel?: string;
  /** @deprecated No effect. The trigger keeps `openLabel` and announces its expanded state. */
  closeLabel?: string;
  style?: object;
}

export declare function FabMenu(props: FabMenuProps): import('react').JSX.Element;
