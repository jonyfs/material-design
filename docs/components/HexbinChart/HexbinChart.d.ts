export interface XY { x: number; y: number; }

export interface HexbinChartProps {
  points?: XY[];
  height?: number;
  radius?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Hexagons because a hex lattice has six equidistant neighbours — it distorts local density less. */
export declare function HexbinChart(props: HexbinChartProps): import('react').JSX.Element;

export interface ContourChartProps {
  points?: XY[];
  height?: number;
  levels?: number;
  grid?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Filled level bands, not traced isolines — honest about its resolution via `grid`. */
export declare function ContourChart(props: ContourChartProps): import('react').JSX.Element;

export interface QuadrantPoint { label?: string; x: number; y: number; }

export interface QuadrantChartProps {
  points?: QuadrantPoint[];
  height?: number;
  xLabel?: string;
  yLabel?: string;
  /** Clockwise from top-right. The naming IS the interpretation, so it lives in the caller's words. */
  quadrantLabels?: [string, string, string, string];
  midX?: number;
  midY?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function QuadrantChart(props: QuadrantChartProps): import('react').JSX.Element;

export interface VoronoiChartProps {
  points?: QuadrantPoint[];
  height?: number;
  /** Raster resolution. In the API because the layout is an approximation, not exact edges. */
  cell?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function VoronoiChart(props: VoronoiChartProps): import('react').JSX.Element;

export interface MatrixChartProps {
  nodes?: string[];
  links?: {from: string; to: string; value?: number}[];
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** No edge crossings at all — readable where a force layout becomes a hairball. Paths are harder to trace. */
export declare function MatrixChart(props: MatrixChartProps): import('react').JSX.Element;
