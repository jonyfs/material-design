export interface VerticalFloatingToolbarProps {
  children?: React.ReactNode;
  vibrant?: boolean;
  /** Primary action shown after the actions, for example a Fab. */
  fab?: React.ReactNode;
  /** Names the toolbar for assistive technology, for example "Editing tools". */
  accessibilityLabel: string;
  style?: object;
}

export declare function VerticalFloatingToolbar(props: VerticalFloatingToolbarProps): import('react').JSX.Element;
export declare function VerticalToolbarDivider(props: { style?: object }): import('react').JSX.Element;
