export interface ComboChartProps {
  labels?: string[];
  bars?: {label?: string; data: number[]};
  line?: {label?: string; data: number[]};
  height?: number;
  lineUnit?: string;
  barUnit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Two axes only because two UNITS — two axes for the same unit lets the author choose where they cross. */
export declare function ComboChart(props: ComboChartProps): import('react').JSX.Element;

export interface DotPlotRow { label?: string; values: number[]; }

export interface DotPlotChartProps {
  rows?: DotPlotRow[];
  seriesLabels?: string[];
  unit?: string;
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Cleveland dot plot — position on a common scale beats length, and uses a fraction of the ink. */
export declare function DotPlotChart(props: DotPlotChartProps): import('react').JSX.Element;

export interface RangeBarRow { label?: string; low: number; high: number; }

export interface RangeBarChartProps {
  rows?: RangeBarRow[];
  unit?: string;
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** The one case where a non-zero baseline is correct: the interval IS the value. */
export declare function RangeBarChart(props: RangeBarChartProps): import('react').JSX.Element;

export interface StepAreaChartProps {
  series?: {label?: string; data: number[]}[];
  labels?: string[];
  height?: number;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** A held quantity, filled — the area is the integral. For headcount, inventory, seats in use. */
export declare function StepAreaChart(props: StepAreaChartProps): import('react').JSX.Element;

export interface NormalizedBarChartProps {
  series?: {label?: string; data: number[]}[];
  labels?: string[];
  height?: number;
  orientation?: 'vertical' | 'horizontal';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Every bar reaches full length, so three observations look as substantial as three thousand. */
export declare function NormalizedBarChart(props: NormalizedBarChartProps): import('react').JSX.Element;
