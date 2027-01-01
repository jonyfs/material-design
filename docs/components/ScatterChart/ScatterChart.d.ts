export interface ScatterPoint { x: number; y: number; r?: number; label?: string; }

export interface ScatterChartProps {
  series?: {label?: string; points: ScatterPoint[]}[];
  height?: number;
  grid?: boolean;
  bubble?: boolean;
  maxRadius?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function ScatterChart(props: ScatterChartProps): import('react').JSX.Element;
/** Scatter with a third variable on radius. Radius scales by √value so AREA tracks the number. */
export declare function BubbleChart(props: ScatterChartProps): import('react').JSX.Element;

export interface HistogramChartProps {
  data?: number[];
  bins?: number;
  height?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Bars touch, because the x axis is continuous — that is what separates a histogram from a bar chart. */
export declare function HistogramChart(props: HistogramChartProps): import('react').JSX.Element;

export interface BoxPlotGroup { label?: string; data: number[]; }

export interface BoxPlotChartProps {
  groups?: BoxPlotGroup[];
  height?: number;
  labels?: string[];
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Five-number summary with 1.5·IQR whiskers; outliers drawn individually rather than stretching them. */
export declare function BoxPlotChart(props: BoxPlotChartProps): import('react').JSX.Element;
