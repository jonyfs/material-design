export interface DonutSlice { label?: string; value: number; }

export interface DonutChartProps {
  slices?: DonutSlice[];
  size?: number;
  /** Ring width as a fraction of the radius. 1 gives a solid disc. */
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Parts of one whole only — values are normalised against their own sum. */
export declare function DonutChart(props: DonutChartProps): import('react').JSX.Element;

export interface GaugeChartProps {
  value?: number;
  min?: number;
  max?: number;
  size?: number;
  thickness?: number;
  label?: string;
  unit?: string;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export declare function GaugeChart(props: GaugeChartProps): import('react').JSX.Element;

export interface ChartLegendProps {
  series?: {label?: string; value?: string}[];
  distinguishBy?: 'color' | 'color+dash';
  style?: object;
}

export declare function ChartLegend(props: ChartLegendProps): import('react').JSX.Element;
