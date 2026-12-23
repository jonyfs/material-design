export interface RailItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode; }

export interface WideNavigationRailProps {
  items?: RailItem[];
  activeKey?: string;
  expanded?: boolean;
  header?: React.ReactNode;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function WideNavigationRail(props: WideNavigationRailProps): import('react').JSX.Element;

export declare const ModalWideNavigationRail: React.FC<WideNavigationRailProps>;
