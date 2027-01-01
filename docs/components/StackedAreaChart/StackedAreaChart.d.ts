export interface TimeSeries { label?: string; data: number[]; }

export interface StackedAreaChartProps {
  series?: TimeSeries[];
  labels?: string[];
  height?: number;
  /** 100% stacking. Answers "how is the mix changing" and deliberately discards the total. */
  normalise?: boolean;
  curve?: 'linear' | 'smooth';
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Only the bottom band sits on a flat baseline — put the largest, steadiest series there. */
export declare function StackedAreaChart(props: StackedAreaChartProps): import('react').JSX.Element;

export interface StreamGraphProps {
  series?: TimeSeries[];
  labels?: string[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Centred baseline, deliberately no y axis — an axis would imply a precision it cannot deliver. */
export declare function StreamGraph(props: StreamGraphProps): import('react').JSX.Element;

export interface StepLineChartProps {
  series?: TimeSeries[];
  labels?: string[];
  height?: number;
  /** When the step happens relative to the sample. 'after' suits "this value until the next reading". */
  align?: 'before' | 'after' | 'middle';
  points?: boolean;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** For discrete change. A smooth line invents intermediate values that never existed. */
export declare function StepLineChart(props: StepLineChartProps): import('react').JSX.Element;

export interface RangeBand { label?: string; low: number[]; high: number[]; mid?: number[]; }

export interface RangeAreaChartProps {
  band?: RangeBand;
  labels?: string[];
  height?: number;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Forecast or interval. The envelope is what says the single line is not known. */
export declare function RangeAreaChart(props: RangeAreaChartProps): import('react').JSX.Element;

export interface CalendarHeatmapProps {
  values?: {date: string; value: number}[];
  weeks?: number;
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  startWeekday?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Takes DATES and does the calendar arithmetic. Five intensity buckets, the most legible at 12px. */
export declare function CalendarHeatmap(props: CalendarHeatmapProps): import('react').JSX.Element;
