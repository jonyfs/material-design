export interface BarSeries { label?: string; data: number[]; }

export interface BarChartProps {
  series?: BarSeries[];
  labels?: string[];
  height?: number;
  orientation?: 'vertical' | 'horizontal';
  stacked?: boolean;
  grid?: boolean;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Bars always start at zero — a truncated bar axis misstates the comparison, so it is not an option. */
export declare function BarChart(props: BarChartProps): import('react').JSX.Element;
