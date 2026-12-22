export interface ButtonGroupProps {
  /** One control: a 2dp gap, full outer corners and small inner ones. */
  connected?: boolean;
  /** For every Button and ToggleButton in the group that names no `size` of its own. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  children?: React.ReactNode;
  style?: object;
}

export declare function ButtonGroup(props: ButtonGroupProps): import('react').JSX.Element;
