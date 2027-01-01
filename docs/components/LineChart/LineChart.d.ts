export interface ChartSeries { label?: string; data: number[]; }

export interface LineChartProps {
  series?: ChartSeries[];
  labels?: string[];
  height?: number;
  /** Fill under the line. Turning this on also anchors the axis at zero unless `baseline` says otherwise. */
  area?: boolean;
  curve?: 'linear' | 'smooth';
  points?: boolean;
  grid?: boolean;
  axis?: boolean;
  /** 'zero' for quantities, 'auto' for trends. Defaults to 'zero' when `area`, 'auto' otherwise. */
  baseline?: 'zero' | 'auto';
  /** Series are separated by colour AND dash by default; colour alone fails WCAG 1.4.1. */
  distinguishBy?: 'color' | 'color+dash';
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function LineChart(props: LineChartProps): import('react').JSX.Element;
export declare function AreaChart(props: LineChartProps): import('react').JSX.Element;

export interface SparklineProps {
  data?: number[];
  height?: number;
  width?: number;
  area?: boolean;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export declare function Sparkline(props: SparklineProps): import('react').JSX.Element;
