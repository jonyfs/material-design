export interface TabItem { key: string; label: string; icon?: React.ReactNode; }
export interface TabsProps {
  variant?: 'primary' | 'secondary';
  tabs?: TabItem[];
  activeKey?: string;
  scrollable?: boolean;
  onChange?: (key: string) => void;
  style?: object;
}

/** Primary (pill indicator) or secondary (full underline) tab bar. Indicator measured via onLayout. */
export declare function Tabs(props: TabsProps): import('react').JSX.Element;
