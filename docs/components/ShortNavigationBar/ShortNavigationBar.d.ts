export interface ShortNavItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; }

export interface ShortNavigationBarProps {
  items?: ShortNavItem[];
  activeKey?: string;
  arrangement?: 'equal-weight' | 'centered';
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function ShortNavigationBar(props: ShortNavigationBarProps): import('react').JSX.Element;
