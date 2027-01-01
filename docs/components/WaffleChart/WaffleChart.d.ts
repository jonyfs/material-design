export interface WaffleSlice { label?: string; value: number; }

export interface WaffleChartProps {
  slices?: WaffleSlice[];
  columns?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** 10×10 by default so each square is exactly one percent — the reader counts instead of judging an angle. */
export declare function WaffleChart(props: WaffleChartProps): import('react').JSX.Element;

export interface PictogramRow { label?: string; value: number; }

export interface PictogramChartProps {
  rows?: PictogramRow[];
  /** How much one glyph represents. Glyphs REPEAT at a fixed size; they are never scaled. */
  per?: number;
  glyph?: 'circle' | 'square' | 'person';
  size?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function PictogramChart(props: PictogramChartProps): import('react').JSX.Element;

export interface SunburstNode { label?: string; value?: number; children?: SunburstNode[]; }

export interface SunburstChartProps {
  root?: SunburstNode;
  size?: number;
  rings?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Hierarchy as rings. Parent values are summed from children, never trusted. */
export declare function SunburstChart(props: SunburstChartProps): import('react').JSX.Element;

export interface MarimekkoColumn { label?: string; width: number; parts: {label?: string; value: number}[]; }

export interface MarimekkoChartProps {
  columns?: MarimekkoColumn[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Stacked bars whose WIDTHS also carry a value — two dimensions where a stacked bar has one. */
export declare function MarimekkoChart(props: MarimekkoChartProps): import('react').JSX.Element;

export interface RadialBarRow { label?: string; value: number; }

export interface RadialBarChartProps {
  rows?: RadialBarRow[];
  size?: number;
  max?: number;
  thickness?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Concentric arcs. Honestly a decorative encoding — an inner ring is shorter than an outer one at the
 * same value, so a bar chart is more accurate. Here because progress-ring stacks are a real pattern;
 * every row prints its number so the reader never relies on arc length.
 */
export declare function RadialBarChart(props: RadialBarChartProps): import('react').JSX.Element;
