export interface DataReadoutProps {
  label?: string;
  value?: string | number;
  unit?: string;
  trend?: {direction: 'up' | 'down'; label: string};
  size?: 'sm' | 'md' | 'lg';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  /** Animate toward changes instead of snapping. Numeric values only. */
  live?: boolean;
  style?: object;
}

/**
 * A live numeric value in the instrument-panel idiom. Needs `fontVariant: ['tabular-nums']`,
 * not the CSS spelling.
 */
export declare function DataReadout(props: DataReadoutProps): import('react').JSX.Element;
