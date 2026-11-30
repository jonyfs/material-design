import type {NavDestination} from '../NavigationBar/NavigationBar';
export interface NavigationSuiteProps {
  destinations: NavDestination[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Use a permanent drawer instead of a rail at expanded width. */
  drawerWhenExpanded?: boolean;
  /** Drawer heading, when shown. */
  drawerHeadline?: string;
  /** Override the measured width, in dp. */
  width?: number;
  /** Override the measured height, in dp. */
  height?: number;
  children?: React.ReactNode;
  style?: object;
}

export declare function NavigationSuite(props: NavigationSuiteProps): import('react').JSX.Element;
