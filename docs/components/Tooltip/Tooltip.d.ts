export interface TooltipProps {
  open?: boolean;
  /** `plain` describes an element and is `role="tooltip"`; `rich` explains and is a `dialog`. */
  variant?: 'plain' | 'rich';
  /** Rich only — a short title above the body. */
  subhead?: string;
  children?: React.ReactNode;
  /** Rich only — up to two text actions; a plain tooltip cannot hold anything reachable. */
  actions?: {label: string; onPress?: () => void}[];
  /** Points the caret and applies the 8dp offset; actual positioning needs a measured rect. */
  placement?: 'top' | 'bottom' | 'left' | 'right';
  onDismiss?: () => void;
  style?: object;
}

export declare function Tooltip(props: TooltipProps): import('react').JSX.Element;
