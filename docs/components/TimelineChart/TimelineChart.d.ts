export interface TimelineEvent { label?: string; at: number; kind?: 'milestone' | 'note'; }

export interface TimelineChartProps {
  events?: TimelineEvent[];
  min?: number;
  max?: number;
  height?: number;
  ticks?: string[];
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** INSTANTS, where GanttChart draws spans. Labels alternate above and below to survive close spacing. */
export declare function TimelineChart(props: TimelineChartProps): import('react').JSX.Element;

export interface LorenzCurveChartProps {
  values?: number[];
  height?: number;
  showGini?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Concentration. The diagonal is equality and the gap to it is the inequality, so the diagonal is drawn. */
export declare function LorenzCurveChart(props: LorenzCurveChartProps): import('react').JSX.Element;

export interface SmallMultipleSeries { label?: string; data: number[]; }

export interface SmallMultiplesChartProps {
  panels?: SmallMultipleSeries[];
  columns?: number;
  panelHeight?: number;
  /** True by default. Per-panel scales maximise each shape and make cross-panel comparison a lie. */
  sharedScale?: boolean;
  area?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function SmallMultiplesChart(props: SmallMultiplesChartProps): import('react').JSX.Element;

export interface BigNumberChartProps {
  value?: string | number;
  label?: string;
  delta?: number;
  deltaUnit?: string;
  /** Required for the chart to judge at all — for churn or cost, a decrease is good. */
  improveWhen?: 'up' | 'down';
  trend?: number[];
  unit?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Direction is stated in words as well as colour and arrow, so it survives greyscale. */
export declare function BigNumberChart(props: BigNumberChartProps): import('react').JSX.Element;

export interface RadialLineChartProps {
  series?: {label?: string; data: number[]}[];
  axes?: string[];
  size?: number;
  max?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Closed loop, so December meets January. The axis order is a real sequence, unlike a radar's. */
export declare function RadialLineChart(props: RadialLineChartProps): import('react').JSX.Element;
