export interface ChordLink { from: string; to: string; value: number; }

export interface ChordChartProps {
  nodes?: string[];
  links?: ChordLink[];
  size?: number;
  thickness?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Symmetric flows — the case a Sankey cannot take, where A→B and B→A both exist. */
export declare function ChordChart(props: ChordChartProps): import('react').JSX.Element;

export interface ArcDiagramProps {
  nodes?: string[];
  links?: {from: string; to: string; value?: number}[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Nodes on a line, links as arcs. Node order is fixed, so two diagrams are comparable. */
export declare function ArcDiagram(props: ArcDiagramProps): import('react').JSX.Element;

export interface NetworkNode { id: string; label?: string; group?: number; weight?: number; }

export interface NetworkChartProps {
  nodes?: NetworkNode[];
  links?: {from: string; to: string}[];
  height?: number;
  iterations?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Force layout run to a FIXED iteration count from a FIXED circular seed — deterministic, because a
 * component that draws the same data differently each render breaks every screenshot and test.
 */
export declare function NetworkChart(props: NetworkChartProps): import('react').JSX.Element;

export interface ParallelCoordinatesChartProps {
  dimensions?: string[];
  rows?: {label?: string; values: number[]}[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Five or more dimensions at once. Each axis scales independently; crossings mean negative correlation. */
export declare function ParallelCoordinatesChart(props: ParallelCoordinatesChartProps): import('react').JSX.Element;

export interface ScatterMatrixChartProps {
  dimensions?: string[];
  rows?: number[][];
  cell?: number;
  gap?: number;
  title?: string;
  accessibilityLabel?: string;
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/** Lower triangle only — the upper is the same pairs with axes swapped. */
export declare function ScatterMatrixChart(props: ScatterMatrixChartProps): import('react').JSX.Element;
