export interface DistGroup { label?: string; data: number[]; }

export interface ViolinChartProps {
  groups?: DistGroup[];
  height?: number;
  labels?: string[];
  showMedian?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Mirrored kernel density per group — shows the shape a box plot's five numbers hide. */
export declare function ViolinChart(props: ViolinChartProps): import('react').JSX.Element;

export interface RidgelineChartProps {
  groups?: DistGroup[];
  height?: number;
  /** How far rows overlap. The overlap buys vertical space at the cost of occluding tails. */
  overlap?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function RidgelineChart(props: RidgelineChartProps): import('react').JSX.Element;

export interface DensityChartProps {
  series?: DistGroup[];
  height?: number;
  fill?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Overlaid smooth curves. Past three series use RidgelineChart — the overlap stops being readable. */
export declare function DensityChart(props: DensityChartProps): import('react').JSX.Element;

export interface BeeswarmChartProps {
  groups?: DistGroup[];
  height?: number;
  labels?: string[];
  radius?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Every observation as a dot — the only distribution chart that hides nothing. Under a few hundred points. */
export declare function BeeswarmChart(props: BeeswarmChartProps): import('react').JSX.Element;

export interface ErrorBarPoint { label?: string; value: number; low: number; high: number; }

export interface ErrorBarChartProps {
  points?: ErrorBarPoint[];
  height?: number;
  labels?: string[];
  /** One role for all points — they are readings of one quantity. */
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** A point estimate with its interval. Anything reporting a measured average should use this, not a bar. */
export declare function ErrorBarChart(props: ErrorBarChartProps): import('react').JSX.Element;
