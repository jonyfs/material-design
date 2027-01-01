export interface Candle { o: number; h: number; l: number; c: number; label?: string; }

export interface CandlestickChartProps {
  candles?: Candle[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Direction is carried by hollow-vs-filled as well as colour, so it survives without colour at all. */
export declare function CandlestickChart(props: CandlestickChartProps): import('react').JSX.Element;

export interface BulletRow { label?: string; value: number; target?: number; ranges?: number[]; }

export interface BulletChartProps {
  rows?: BulletRow[];
  max?: number;
  unit?: string;
  /** One role for all rows — the comparison is measure-to-target, not row-to-row. */
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** The replacement for a row of gauges — bullets stack and share one scale, so they can be compared. */
export declare function BulletChart(props: BulletChartProps): import('react').JSX.Element;

export interface GanttTask { label?: string; start: number; end: number; row?: number; }

export interface GanttChartProps {
  tasks?: GanttTask[];
  height?: number;
  min?: number;
  max?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Plain numbers for start/end, so the same geometry serves a calendar Gantt and a range bar. */
export declare function GanttChart(props: GanttChartProps): import('react').JSX.Element;
