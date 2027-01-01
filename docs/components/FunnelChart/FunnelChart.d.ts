export interface FunnelStage { label?: string; value: number; }

export interface FunnelChartProps {
  stages?: FunnelStage[];
  height?: number;
  /** Label each stage with its conversion from the previous one. */
  showRate?: boolean;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

export declare function FunnelChart(props: FunnelChartProps): import('react').JSX.Element;

export interface WaterfallStep { label?: string; value: number; total?: boolean; }

export interface WaterfallChartProps {
  steps?: WaterfallStep[];
  height?: number;
  labels?: string[];
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Rises tertiary, falls error, `total` steps drawn from the baseline because a subtotal is a level. */
export declare function WaterfallChart(props: WaterfallChartProps): import('react').JSX.Element;

export interface SankeyLink { from: string; to: string; value: number; }

export interface SankeyChartProps {
  links?: SankeyLink[];
  height?: number;
  nodeWidth?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Two columns, source → destination. A general multi-layer Sankey needs a solver, not a component. */
export declare function SankeyChart(props: SankeyChartProps): import('react').JSX.Element;

export interface TreemapNode { label?: string; value: number; }

export interface TreemapChartProps {
  nodes?: TreemapNode[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Squarified layout — long thin rectangles of equal area do not look equal. */
export declare function TreemapChart(props: TreemapChartProps): import('react').JSX.Element;
