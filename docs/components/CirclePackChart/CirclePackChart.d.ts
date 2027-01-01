export interface PackNode { label?: string; value: number; }

export interface CirclePackChartProps {
  nodes?: PackNode[];
  size?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Radius scales by √value. Deterministic spiral placement — the same data always packs identically. */
export declare function CirclePackChart(props: CirclePackChartProps): import('react').JSX.Element;

export interface IcicleNode { label?: string; value?: number; children?: IcicleNode[]; }

export interface IcicleChartProps {
  root?: IcicleNode;
  height?: number;
  depth?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** The rectangular sunburst, and the more readable one — band widths are directly comparable. */
export declare function IcicleChart(props: IcicleChartProps): import('react').JSX.Element;

export interface WordCloudWord { text: string; value: number; }

export interface WordCloudChartProps {
  words?: WordCloudWord[];
  height?: number;
  minSize?: number;
  maxSize?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * The least accurate encoding in the family — a ranked bar chart beats it on every measure except being
 * read. Size maps to √value so area tracks frequency, and every word is listed with its number.
 */
export declare function WordCloudChart(props: WordCloudChartProps): import('react').JSX.Element;

export interface ActivityRing { label?: string; value: number; max?: number; }

export interface ActivityRingsChartProps {
  rings?: ActivityRing[];
  size?: number;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Closed loops for CLOSING goals; RadialBarChart's open arcs are for comparing them. Per-ring `max`. */
export declare function ActivityRingsChart(props: ActivityRingsChartProps): import('react').JSX.Element;

export interface SpiralChartProps {
  data?: number[];
  size?: number;
  turns?: number;
  labels?: string[];
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Each turn is one cycle, so the same phase lands on the same radius. For spotting a cycle, not reading a value. */
export declare function SpiralChart(props: SpiralChartProps): import('react').JSX.Element;
