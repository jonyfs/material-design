export interface RadarChartProps {
  axes?: string[];
  series?: {label?: string; data: number[]}[];
  size?: number;
  /** One scale for every axis — per-axis scales make the enclosed shape meaningless. */
  max?: number;
  rings?: number;
  fill?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function RadarChart(props: RadarChartProps): import('react').JSX.Element;

export interface PolarAreaChartProps {
  slices?: {label?: string; value: number}[];
  size?: number;
  rings?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** For cyclical categories (months, hours, compass points); a bar chart compares unordered ones better. */
export declare function PolarAreaChart(props: PolarAreaChartProps): import('react').JSX.Element;

export interface HeatmapChartProps {
  matrix?: number[][];
  rowLabels?: string[];
  colLabels?: string[];
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Intensity by opacity of one role, not a rainbow ramp — ordered by construction, survives greyscale. */
export declare function HeatmapChart(props: HeatmapChartProps): import('react').JSX.Element;
