export interface AppBarAction {
  key: string;
  /** Accessible name and overflow menu text. */
  label: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onPress?: () => void;
}
export interface AppBarRowProps {
  actions: AppBarAction[];
  /** Strings for the overflow button. */
  labels?: { overflow?: string };
  style?: object;
}

export declare function AppBarRow(props: AppBarRowProps): import('react').JSX.Element;
