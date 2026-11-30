export interface ExpressiveNavItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; }

export interface ExpressiveNavBarProps {
  destinations?: ExpressiveNavItem[];
  activeKey?: string;
  onChange?: (key: string) => void;
  style?: object;
}

export declare function ExpressiveNavBar(props: ExpressiveNavBarProps): import('react').JSX.Element;
