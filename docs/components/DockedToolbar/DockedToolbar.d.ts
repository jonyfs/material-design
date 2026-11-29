export interface DockedToolbarProps { children?: React.ReactNode; vibrant?: boolean; style?: object; }

export interface FlexibleBottomAppBarProps {
  children?: React.ReactNode;
  fab?: React.ReactNode;
  arrangement?: 'spaced' | 'centered' | 'start';
  height?: 'medium' | 'large';
  style?: object;
}

export declare function DockedToolbar(props: DockedToolbarProps): JSX.Element;

export declare function FlexibleBottomAppBar(props: FlexibleBottomAppBarProps): JSX.Element;
