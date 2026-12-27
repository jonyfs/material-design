export interface DrawerItem { key: string; label: string; icon?: React.ReactNode; badge?: React.ReactNode; }
export interface DrawerSection { header?: string; items: DrawerItem[]; }
export interface NavigationDrawerProps {
  sections?: DrawerSection[];
  activeKey?: string;
  onChange?: (key: string) => void;
  headline?: string;
  /** Names the navigation landmark. Defaults to the headline, else "Navigation". */
  accessibilityLabel?: string;
  style?: object;
}

/** The drawer panel (not the modal scrim/slide — that is a Modal in your app). Full-width pill indicator. */
export declare function NavigationDrawer(props: NavigationDrawerProps): import('react').JSX.Element;
