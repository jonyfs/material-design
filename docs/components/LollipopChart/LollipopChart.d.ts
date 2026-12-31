export interface RankRow { label?: string; value: number; }

export interface LollipopChartProps {
  rows?: RankRow[];
  height?: number;
  unit?: string;
  /** ONE role for every row — these are values of the same measure, not different series. */
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  /** Descending by default — a ranking the reader has to sort themselves is not a ranking. */
  sort?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function LollipopChart(props: LollipopChartProps): import('react').JSX.Element;

export interface DumbbellRow { label?: string; from: number; to: number; }

export interface DumbbellChartProps {
  rows?: DumbbellRow[];
  height?: number;
  fromLabel?: string;
  toLabel?: string;
  unit?: string;
  /** Which direction is GOOD. Omit and the chart makes no judgement — for churn, down is better. */
  improveWhen?: 'up' | 'down';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Before and after, joined. The line IS the change — grouped bars leave the reader subtracting. */
export declare function DumbbellChart(props: DumbbellChartProps): import('react').JSX.Element;

export interface SlopeSeries { label?: string; data: number[]; }

export interface SlopeChartProps {
  series?: SlopeSeries[];
  stops?: string[];
  height?: number;
  /** Rank mode puts POSITION on the y axis instead of value — a different question, not a variant. */
  rank?: boolean;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function SlopeChart(props: SlopeChartProps): import('react').JSX.Element;
/** The ranked slope chart. Shows who overtook whom. */
export declare function BumpChart(props: SlopeChartProps): import('react').JSX.Element;

export interface ParetoChartProps {
  rows?: RankRow[];
  height?: number;
  threshold?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Bars descending plus the cumulative line. The line is not optional — it is the work the chart does. */
export declare function ParetoChart(props: ParetoChartProps): import('react').JSX.Element;

export interface PyramidRow { label?: string; left: number; right: number; }

export interface PopulationPyramidChartProps {
  rows?: PyramidRow[];
  leftLabel?: string;
  rightLabel?: string;
  height?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Two series mirrored on ONE shared scale — per-side scales destroy the comparison silently. */
export declare function PopulationPyramidChart(props: PopulationPyramidChartProps): import('react').JSX.Element;
/** The same geometry for sensitivity ranges. */
export declare function TornadoChart(props: PopulationPyramidChartProps): import('react').JSX.Element;
