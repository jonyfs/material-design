export interface NavDestination { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode; }
export interface NavigationBarProps {
  destinations?: NavDestination[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

/** Bottom navigation bar, 3–5 destinations. Wrap with the safe-area bottom inset — not self-positioning. */
export declare function NavigationBar(props: NavigationBarProps): import('react').JSX.Element;
