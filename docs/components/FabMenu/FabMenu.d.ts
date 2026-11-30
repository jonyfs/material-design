export interface FabMenuItem { key: string; label: string; icon: React.ReactNode; onPress?: () => void; }

export interface FabMenuProps {
  items?: FabMenuItem[];
  open?: boolean;
  icon?: React.ReactNode;
  closeIcon?: React.ReactNode;
  onToggle?: () => void;
  style?: object;
}

export declare function FabMenu(props: FabMenuProps): import('react').JSX.Element;
