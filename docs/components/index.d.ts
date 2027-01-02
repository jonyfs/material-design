/* Material Design — component types (documentation). Concatenated from each components/<Comp>/<Comp>.d.ts. */

// ---- Button.d.ts
export interface ButtonProps {
  /** Ascending emphasis: text < outlined < elevated < tonal < filled. */
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text';
  /** M3 Expressive sizes. 'm' is the 56dp expressive height; 's' is the 40dp baseline. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** The corner at rest: a pill (default) or the M3 square corner of the size. Both tighten while pressed. */
  shape?: 'round' | 'square';
  /** Content alignment. `start` is for full-width rows whose marks must form a column — an OAuth
   *  stack, a settings row. Centre is the default: a button sized to its content has nothing to
   *  align against. */
  align?: 'center' | 'start';
  disabled?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
  children?: React.ReactNode;
}

/** Common button, in ascending emphasis. State layer is an overlay View — RN has no pseudo-elements. */
export declare function Button(props: ButtonProps): import('react').JSX.Element;

// ---- Fab.d.ts
export interface FabProps {
  /** The pressable element, for example to give it focus. */
  ref?: React.Ref<any>;
  variant?: 'surface' | 'primary' | 'secondary' | 'tertiary';
  size?: 'small' | 'medium' | 'large';
  icon?: React.ReactNode;
  /** Renders the extended FAB — wider, with a label beside the icon. */
  label?: string;
  /** Whether an extended FAB shows its label. It needs both `label` and `icon` to collapse. Defaults to true. */
  expanded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
}

/** Floating action button. RN has no position:fixed — see the prompt for placement. */
export declare function Fab(props: FabProps): import('react').JSX.Element;

// ---- IconButton.d.ts
export interface IconButtonProps {
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  icon?: React.ReactNode;
  /** Shown instead of `icon` while selected. */
  selectedIcon?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
  /** A size name (32, 40, 56, 96 or 136dp, with 20, 24, 24, 32 or 40dp icons) or any number of dp. 40 by default.
   *  The touch target is extended to 48dp with hitSlop regardless. */
  size?: number | 'xs' | 's' | 'm' | 'l' | 'xl';
  onPress?: () => void;
  /** Required — RN announces nothing for an unlabelled icon button. */
  accessibilityLabel: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
}

/** A single-icon action in a 40dp target, touch-extended to 48dp. */
export declare function IconButton(props: IconButtonProps): import('react').JSX.Element;

// ---- BarChart.d.ts
export interface BarSeries { label?: string; data: number[]; }

export interface BarChartProps {
  series?: BarSeries[];
  labels?: string[];
  height?: number;
  orientation?: 'vertical' | 'horizontal';
  stacked?: boolean;
  grid?: boolean;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Bars always start at zero — a truncated bar axis misstates the comparison, so it is not an option. */
export declare function BarChart(props: BarChartProps): import('react').JSX.Element;

// ---- CandlestickChart.d.ts
export interface Candle { o: number; h: number; l: number; c: number; label?: string; }

export interface CandlestickChartProps {
  candles?: Candle[];
  height?: number;
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** Plain numbers for start/end, so the same geometry serves a calendar Gantt and a range bar. */
export declare function GanttChart(props: GanttChartProps): import('react').JSX.Element;

// ---- ChartTooltip.d.ts
export interface ChartDatum {
  seriesIndex?: number;
  seriesLabel?: string;
  index?: number;
  label?: string;
  value?: number;
  extra?: Record<string, unknown>;
}

/**
 * Shared chart interaction: tooltip state, one hit target per mark, and a uniform datum.
 *
 * Press-in shows the tooltip, press-out fires `onSelect` — React Native has no hover, so a tap cannot
 * mean both "tell me" and "take me there". Pointer enter/leave adds hover on the web without changing
 * the touch path. Hit targets are focusable buttons with a generated accessible name, so a keyboard or
 * screen-reader user reaches the numbers too.
 */
export declare function useChartSelection(opts?: {
  onSelect?: (d: ChartDatum) => void;
  format?: (d: ChartDatum) => string;
}): {
  active: {d: ChartDatum; x: number; y: number} | null;
  hitProps: (d: ChartDatum, box: {x: number; y: number; w: number; h: number}) => Record<string, unknown>;
  describe: (d: ChartDatum) => string;
  hide: () => void;
  interactive: boolean;
};

export declare function ChartTooltip(props: {
  active: {d: ChartDatum; x: number; y: number} | null;
  describe: (d: ChartDatum) => string;
  width?: number;
}): import('react').JSX.Element | null;

/** Absolutely-positioned layer for hit targets; `box-none` so gaps stay transparent to touch. */
export declare function ChartHitLayer(props: {children?: React.ReactNode}): import('react').JSX.Element;

export declare function ChartHit(props: Record<string, unknown>): import('react').JSX.Element;

// ---- ChordChart.d.ts
export interface ChordLink { from: string; to: string; value: number; }

export interface ChordChartProps {
  nodes?: string[];
  links?: ChordLink[];
  size?: number;
  thickness?: number;
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** Lower triangle only — the upper is the same pairs with axes swapped. */
export declare function ScatterMatrixChart(props: ScatterMatrixChartProps): import('react').JSX.Element;

// ---- CirclePackChart.d.ts
export interface PackNode { label?: string; value: number; }

export interface CirclePackChartProps {
  nodes?: PackNode[];
  size?: number;
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** Each turn is one cycle, so the same phase lands on the same radius. For spotting a cycle, not reading a value. */
export declare function SpiralChart(props: SpiralChartProps): import('react').JSX.Element;

// ---- ComboChart.d.ts
export interface ComboChartProps {
  labels?: string[];
  bars?: {label?: string; data: number[]};
  line?: {label?: string; data: number[]};
  height?: number;
  lineUnit?: string;
  barUnit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Two axes only because two UNITS — two axes for the same unit lets the author choose where they cross. */
export declare function ComboChart(props: ComboChartProps): import('react').JSX.Element;

export interface DotPlotRow { label?: string; values: number[]; }

export interface DotPlotChartProps {
  rows?: DotPlotRow[];
  seriesLabels?: string[];
  unit?: string;
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Cleveland dot plot — position on a common scale beats length, and uses a fraction of the ink. */
export declare function DotPlotChart(props: DotPlotChartProps): import('react').JSX.Element;

export interface RangeBarRow { label?: string; low: number; high: number; }

export interface RangeBarChartProps {
  rows?: RangeBarRow[];
  unit?: string;
  height?: number;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** The one case where a non-zero baseline is correct: the interval IS the value. */
export declare function RangeBarChart(props: RangeBarChartProps): import('react').JSX.Element;

export interface StepAreaChartProps {
  series?: {label?: string; data: number[]}[];
  labels?: string[];
  height?: number;
  title?: string;
  unit?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** A held quantity, filled — the area is the integral. For headcount, inventory, seats in use. */
export declare function StepAreaChart(props: StepAreaChartProps): import('react').JSX.Element;

export interface NormalizedBarChartProps {
  series?: {label?: string; data: number[]}[];
  labels?: string[];
  height?: number;
  orientation?: 'vertical' | 'horizontal';
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Every bar reaches full length, so three observations look as substantial as three thousand. */
export declare function NormalizedBarChart(props: NormalizedBarChartProps): import('react').JSX.Element;

// ---- DonutChart.d.ts
export interface DonutSlice { label?: string; value: number; }

export interface DonutChartProps {
  slices?: DonutSlice[];
  size?: number;
  /** Ring width as a fraction of the radius. 1 gives a solid disc. */
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Parts of one whole only — values are normalised against their own sum. */
export declare function DonutChart(props: DonutChartProps): import('react').JSX.Element;

export interface GaugeChartProps {
  value?: number;
  min?: number;
  max?: number;
  size?: number;
  thickness?: number;
  label?: string;
  unit?: string;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export declare function GaugeChart(props: GaugeChartProps): import('react').JSX.Element;

export interface ChartLegendProps {
  series?: {label?: string; value?: string}[];
  distinguishBy?: 'color' | 'color+dash';
  style?: object;
}

export declare function ChartLegend(props: ChartLegendProps): import('react').JSX.Element;

// ---- FunnelChart.d.ts
export interface FunnelStage { label?: string; value: number; }

export interface FunnelChartProps {
  stages?: FunnelStage[];
  height?: number;
  /** Label each stage with its conversion from the previous one. */
  showRate?: boolean;
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** Squarified layout — long thin rectangles of equal area do not look equal. */
export declare function TreemapChart(props: TreemapChartProps): import('react').JSX.Element;

// ---- Grade.d.ts
export interface GradeColumn {
  key: string;
  label?: string;
  /** `text` left-aligns; `number` right-aligns with tabular figures; `bar`/`heat` encode visually. */
  render?: 'text' | 'number' | 'bar' | 'heat';
  width?: number;
  /** Appended after the number, for "%", "ms", "kg". */
  unit?: string;
  /** ISO 4217 code ("BRL", "USD"). Formats as money in the grade's locale — grouping and symbol position included. */
  currency?: string;
  /** Fixed decimals. Defaults to 0 for currency. */
  decimals?: number;
  align?: 'left' | 'right';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
}

export interface GradeProps {
  /** BCP 47 tag for number and currency formatting. Defaults to the device locale. */
  locale?: string;
  columns?: GradeColumn[];
  rows?: Record<string, unknown>[];
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
  /** Sorting is CONTROLLED — the grid never mutates the caller's rows. */
  onSort?: (key: string, dir: 'asc' | 'desc') => void;
  onRowPress?: (row: Record<string, unknown>, index: number) => void;
  height?: number;
  zebra?: boolean;
  title?: string;
  style?: object;
}

/**
 * Data grid with charts in its cells. Numeric columns use tabular figures so decimal points line up;
 * headers carry `aria-sort`; `bar` and `heat` scale against their own column's extent, never a global one.
 */
export declare function Grade(props: GradeProps): import('react').JSX.Element;

// ---- HexbinChart.d.ts
export interface XY { x: number; y: number; }

export interface HexbinChartProps {
  points?: XY[];
  height?: number;
  radius?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** No edge crossings at all — readable where a force layout becomes a hairball. Paths are harder to trace. */
export declare function MatrixChart(props: MatrixChartProps): import('react').JSX.Element;

// ---- LineChart.d.ts
export interface ChartSeries { label?: string; data: number[]; }

export interface LineChartProps {
  series?: ChartSeries[];
  labels?: string[];
  height?: number;
  /** Fill under the line. Turning this on also anchors the axis at zero unless `baseline` says otherwise. */
  area?: boolean;
  curve?: 'linear' | 'smooth';
  points?: boolean;
  grid?: boolean;
  axis?: boolean;
  /** 'zero' for quantities, 'auto' for trends. Defaults to 'zero' when `area`, 'auto' otherwise. */
  baseline?: 'zero' | 'auto';
  /** Series are separated by colour AND dash by default; colour alone fails WCAG 1.4.1. */
  distinguishBy?: 'color' | 'color+dash';
  unit?: string;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

export declare function LineChart(props: LineChartProps): import('react').JSX.Element;
export declare function AreaChart(props: LineChartProps): import('react').JSX.Element;

export interface SparklineProps {
  data?: number[];
  height?: number;
  width?: number;
  area?: boolean;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  accessibilityLabel?: string;
  style?: object;
}

export declare function Sparkline(props: SparklineProps): import('react').JSX.Element;

// ---- LollipopChart.d.ts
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
  style?: object;
}

/** Two series mirrored on ONE shared scale — per-side scales destroy the comparison silently. */
export declare function PopulationPyramidChart(props: PopulationPyramidChartProps): import('react').JSX.Element;
/** The same geometry for sensitivity ranges. */
export declare function TornadoChart(props: PopulationPyramidChartProps): import('react').JSX.Element;

// ---- RadarChart.d.ts
export interface RadarChartProps {
  axes?: string[];
  series?: {label?: string; data: number[]}[];
  size?: number;
  /** One scale for every axis — per-axis scales make the enclosed shape meaningless. */
  max?: number;
  rings?: number;
  fill?: boolean;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

export declare function RadarChart(props: RadarChartProps): import('react').JSX.Element;

export interface PolarAreaChartProps {
  slices?: {label?: string; value: number}[];
  size?: number;
  rings?: number;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** For cyclical categories (months, hours, compass points); a bar chart compares unordered ones better. */
export declare function PolarAreaChart(props: PolarAreaChartProps): import('react').JSX.Element;

export interface HeatmapChartProps {
  matrix?: number[][];
  rowLabels?: string[];
  colLabels?: string[];
  cell?: number;
  gap?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Intensity by opacity of one role, not a rainbow ramp — ordered by construction, survives greyscale. */
export declare function HeatmapChart(props: HeatmapChartProps): import('react').JSX.Element;

// ---- ScatterChart.d.ts
export interface ScatterPoint { x: number; y: number; r?: number; label?: string; }

export interface ScatterChartProps {
  series?: {label?: string; points: ScatterPoint[]}[];
  height?: number;
  grid?: boolean;
  bubble?: boolean;
  maxRadius?: number;
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

export declare function ScatterChart(props: ScatterChartProps): import('react').JSX.Element;
/** Scatter with a third variable on radius. Radius scales by √value so AREA tracks the number. */
export declare function BubbleChart(props: ScatterChartProps): import('react').JSX.Element;

export interface HistogramChartProps {
  data?: number[];
  bins?: number;
  height?: number;
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Bars touch, because the x axis is continuous — that is what separates a histogram from a bar chart. */
export declare function HistogramChart(props: HistogramChartProps): import('react').JSX.Element;

export interface BoxPlotGroup { label?: string; data: number[]; }

export interface BoxPlotChartProps {
  groups?: BoxPlotGroup[];
  height?: number;
  labels?: string[];
  title?: string;
  accessibilityLabel?: string;
  style?: object;
}

/** Five-number summary with 1.5·IQR whiskers; outliers drawn individually rather than stretching them. */
export declare function BoxPlotChart(props: BoxPlotChartProps): import('react').JSX.Element;

// ---- StackedAreaChart.d.ts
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
  style?: object;
}

/** Takes DATES and does the calendar arithmetic. Five intensity buckets, the most legible at 12px. */
export declare function CalendarHeatmap(props: CalendarHeatmapProps): import('react').JSX.Element;

// ---- DayTape.d.ts
export type DayTapeState = 'done' | 'current' | 'next' | 'booked' | 'break' | 'free';

export interface DayTapeSpan { start: string | number; end: string | number; state: DayTapeState; }

export interface DayTapeLabels {
  day: (from: string, to: string) => string;
  done: (count: number) => string;
  current: (from: string, to: string) => string;
  next: (from: string, to: string) => string;
  booked: (count: number) => string;
  break: (from: string, to: string) => string;
  free: (from: string, to: string) => string;
  now: (time: string) => string;
}

export interface DayTapeProps {
  /** When the day opens: an ISO datetime with its offset or `Z`, or epoch milliseconds. */
  start: string | number;
  end: string | number;
  /** In any order. A span is cut at the edges of the day. */
  spans: DayTapeSpan[];
  /** IANA zone of the place, e.g. "Europe/Paris". */
  timeZone: string;
  /** BCP 47 locale for the hours, e.g. "en-GB". */
  locale: string;
  /** `inverse` for a tape on an `inverseSurface`. */
  tone?: 'surface' | 'inverse';
  /** The line for the current time, drawn only while the day is open. Default true. */
  showNow?: boolean;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  /** Writes an hour of the scale and a time of the summary. */
  formatTime?: (ms: number, where: 'scale' | 'summary') => string;
  /** The words of the summary. A function that returns '' drops its part. */
  labels?: Partial<DayTapeLabels>;
  /** Replaces the whole summary. */
  accessibilityLabel?: string;
  style?: object;
}

/** One working day to scale: done, current, next, booked, breaks, free gaps and a now line. One image, one sentence, nothing to press. */
export declare function DayTape(props: DayTapeProps): import('react').JSX.Element | null;

// ---- TimelineChart.d.ts
export interface TimelineEvent { label?: string; at: number; kind?: 'milestone' | 'note'; }

export interface TimelineChartProps {
  events?: TimelineEvent[];
  min?: number;
  max?: number;
  height?: number;
  ticks?: string[];
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** Closed loop, so December meets January. The axis order is a real sequence, unlike a radar's. */
export declare function RadialLineChart(props: RadialLineChartProps): import('react').JSX.Element;

// ---- ViolinChart.d.ts
export interface DistGroup { label?: string; data: number[]; }

export interface ViolinChartProps {
  groups?: DistGroup[];
  height?: number;
  labels?: string[];
  showMedian?: boolean;
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

export declare function RidgelineChart(props: RidgelineChartProps): import('react').JSX.Element;

export interface DensityChartProps {
  series?: DistGroup[];
  height?: number;
  fill?: boolean;
  title?: string;
  accessibilityLabel?: string;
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
  style?: object;
}

/** A point estimate with its interval. Anything reporting a measured average should use this, not a bar. */
export declare function ErrorBarChart(props: ErrorBarChartProps): import('react').JSX.Element;

// ---- WaffleChart.d.ts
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
  style?: object;
}

/**
 * Concentric arcs. Honestly a decorative encoding — an inner ring is shorter than an outer one at the
 * same value, so a bar chart is more accurate. Here because progress-ring stacks are a real pattern;
 * every row prints its number so the reader never relies on arc length.
 */
export declare function RadialBarChart(props: RadialBarChartProps): import('react').JSX.Element;

// ---- Accordion.d.ts
export interface AccordionItem { key: string; title: string; supporting?: string; content: React.ReactNode; disabled?: boolean; }
export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  /** Controlled open keys. */
  open?: string[];
  defaultOpen?: string[];
  onChange?: (open: string[]) => void;
  variant?: 'divided' | 'separated';
  style?: object;
}
/** Independent sections that expand in place. */
export declare function Accordion(props: AccordionProps): import('react').JSX.Element;

// ---- AppointmentCard.d.ts
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'inService' | 'done' | 'noShow' | 'cancelled';
export interface AppointmentCardProps {
  start: string;
  minutes: number;
  client: {name: string; src?: string};
  services: string[];
  staff?: string;
  status?: AppointmentStatus;
  /** Omit for roles that may not see money. */
  price?: number;
  currency?: string;
  timeZone?: string;
  locale?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
  /** Status names and "to"/"with", for non-English apps. */
  labels?: Partial<Record<AppointmentStatus, string>> & {to?: string; with?: string};
  style?: object;
}
/** One appointment row; status drives the whole visual hierarchy. */
export declare function AppointmentCard(props: AppointmentCardProps): import('react').JSX.Element;

// ---- Banner.d.ts
export interface BannerProps {
  tone?: 'info' | 'success' | 'warning' | 'error';
  /** Defaults by tone; `null` for none. */
  icon?: string | null;
  title?: string;
  children?: React.ReactNode;
  /** At most two are rendered. */
  actions?: {label: string; onPress?: () => void}[];
  onDismiss?: () => void;
  style?: object;
}
/** Persistent inline message about a condition that is still true. */
export declare function Banner(props: BannerProps): import('react').JSX.Element;

// ---- Chip.d.ts
export interface ChipProps {
  variant?: 'assist' | 'filter' | 'input' | 'suggestion';
  label: string;
  /** A Material Symbols name, or your own element; an element without `color` or `size` gets the chip's tint and 18dp. */
  icon?: import('react').ReactNode;
  /** M3 elevated style, for assist, filter and suggestion chips. Ignored on input chips. */
  elevated?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onClose?: () => void;
  style?: object;
}

/** Chip — assist, filter, input or suggestion, optionally elevated. Filter shows a leading check when selected. */
export declare function Chip(props: ChipProps): import('react').JSX.Element;
/** A wrapping row of chips. */
export declare function ChipSet(props: {children?: React.ReactNode; style?: object}): import('react').JSX.Element;

// ---- CircularProgress.d.ts
export interface CircularProgressProps {
  value?: number;
  indeterminate?: boolean;
  size?: number;
  strokeWidth?: number;
  /** Determinate arc needs a drawing lib — wire react-native-svg here. Without it, determinate falls back to the spinner. */
  renderArc?: (opts: {value: number; size: number; strokeWidth: number; color: string; track: string}) => React.ReactNode;
  style?: object;
}

/** Circular progress. Spinner is dependency-free; the determinate arc requires react-native-svg or Skia. */
export declare function CircularProgress(props: CircularProgressProps): import('react').JSX.Element;

// ---- Countdown.d.ts
export interface CountdownLabels {
  /** Announced at zero. Default "Time is up". */
  timeUp: string;
  /** Accessible name of the progress bar. Default "Time left". */
  timeLeft: string;
  /** Announced by a count-up. Default "N minutes elapsed". */
  elapsed: (minutes: number) => string;
}
export interface CountdownProps {
  /** ISO datetime or epoch ms the countdown ends at. Mutually exclusive with `since`. */
  endsAt?: string | number;
  /** ISO datetime or epoch ms to count up from. Mutually exclusive with `endsAt`. */
  since?: string | number;
  duration?: number;
  format?: (mmss: string) => string;
  /** Seconds-left marks at which the polite live region speaks. Default [60, 10]. */
  announceAt?: number[];
  announce?: (secondsLeft: number) => string;
  warnBelow?: number;
  labels?: Partial<CountdownLabels>;
  onExpired?: () => void;
  icon?: string | null;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  style?: object;
}
export interface ElapsedTimerProps {
  since: string | number;
  format?: (minutes: number) => string;
  /** Minutes between announcements. Default 5. */
  announceEvery?: number;
  labels?: Partial<Pick<CountdownLabels, 'elapsed'>>;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  style?: object;
}
/** Time running out, announced at thresholds rather than every second. */
export declare function Countdown(props: CountdownProps): import('react').JSX.Element;
/** Time elapsed in whole minutes, announced every N minutes. */
export declare function ElapsedTimer(props: ElapsedTimerProps): import('react').JSX.Element;

// ---- Dialog.d.ts
export interface DialogProps {
  open?: boolean;
  /** `fullscreen` fills its container, with a top bar of close, headline and `actions`. Default `basic`. */
  variant?: 'basic' | 'fullscreen';
  /** Basic only. */
  icon?: React.ReactNode;
  headline?: string;
  children?: React.ReactNode;
  /** The action row; in a full-screen dialog the confirm at the end of the top bar. */
  actions?: React.ReactNode;
  /** Basic only. Stack the action row vertically when two labels would collide — a call-site decision. */
  stackedActions?: boolean;
  /** Full-screen only: accessible name of the close button, which shows when there is an `onDismiss`. Default `Close dialog`. */
  closeLabel?: string;
  /** Full-screen only: what the system bars cover, in dp. */
  insets?: {top?: number; right?: number; bottom?: number; left?: number};
  onDismiss?: () => void;
  style?: object;
}

/** Dialog surface + scrim (overlay, not a native Modal — wrap in <Modal> in your app). */
export declare function Dialog(props: DialogProps): import('react').JSX.Element;

// ---- EmptyState.d.ts
export interface EmptyStateProps {
  variant?: 'empty' | 'noResults' | 'error' | 'offline';
  headline?: string;
  body?: string;
  icon?: string;
  action?: {label: string; onPress?: () => void};
  secondaryAction?: {label: string; onPress?: () => void};
  compact?: boolean;
  style?: object;
}
/** What a screen shows when there is nothing to show — and which of four reasons it is. */
export declare function EmptyState(props: EmptyStateProps): import('react').JSX.Element;

// ---- LinearProgress.d.ts
export interface LinearProgressProps {
  value?: number;
  indeterminate?: boolean;
  style?: object;
}

/** Linear progress — determinate width or an indeterminate Animated sweep. */
export declare function LinearProgress(props: LinearProgressProps): import('react').JSX.Element;

// ---- List.d.ts
export interface ListProps { children?: React.ReactNode; style?: object; }
export interface ListItemProps {
  headline: string;
  /** Short text above the headline, for a category or a status. */
  overline?: string;
  supporting?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Fades the content and turns `onPress` off. */
  disabled?: boolean;
  /** The chosen row. Announced as pressed on a pressable row, current on a static one, selected with a `role` that takes it. */
  selected?: boolean;
  style?: object;
}

/** Vertical list container. Row height follows line count; supporting text clamps via numberOfLines. */
export declare function List(props: ListProps): import('react').JSX.Element;
/** One list row: leading slot, headline + supporting, trailing slot. Pressable only with onPress. */
export declare function ListItem(props: ListItemProps): import('react').JSX.Element;

// ---- Crest.d.ts
/**
 * The mark of a brand: one of its shapes filled with its seed colour, with a short code on top.
 *
 * It sits on the raw seed colour, not on a role of the scheme, so it looks the same outside and inside that brand's
 * theme: a list of shops or workspaces can be read before any of them is applied. For a person use `Avatar`.
 *
 * Decorative by default, because the name of the brand is normally written beside it. Alone, give it an
 * `accessibilityLabel` and it becomes an image with that name.
 */
export interface CrestProps {
  /** Up to about three characters. */
  code: string;
  /** The brand colour, as `#rgb` or `#rrggbb`. The code is black or white, whichever reads better on it. */
  seed: string;
  /** `MaterialShape` names that carry the brand. A circle when the list is empty. */
  shapes: string[];
  /** Which of `shapes` to draw; wraps around the list. */
  shapeIndex?: number;
  size?: number;
  accessibilityLabel?: string;
  style?: object;
}

/** A brand's mark: one of its shapes in its seed colour, with a short code. Decorative unless labelled. */
export declare function Crest(props: CrestProps): import('react').JSX.Element;

// ---- Hero.d.ts
/**
 * The bold opening area of a brand: a tonal container, generated art behind, your content on top.
 *
 * The art is shapes, gradients and lines only, no photo and no external file. Its colours are the roles of the theme
 * around it, so a brand's seed colour reaches it through `ThemeProvider`. `kind` picks the composition and `shapes`
 * the `MaterialShape`s in it. The art is hidden from assistive tech; color your own content with `onPrimaryContainer`.
 *
 * It opens a screen. For the one thing that matters now use `HighlightCard`, for anything else `Card`.
 */
export type HeroKind = 'masthead' | 'numerals' | 'monogram' | 'greeting' | 'shelf' | 'collage';

export interface HeroProps {
  /**
   * The composition: a striped band (`masthead`), a gradient (`numerals`), double rules (`monogram`), a cluster in one
   * corner (`greeting`), a grid (`shelf`) or scattered shapes (`collage`).
   */
  kind: HeroKind;
  /** `MaterialShape` names, up to five. A missing one is a circle. */
  shapes: string[];
  /** Sits at the bottom of the area. */
  children?: import('react').ReactNode;
  minHeight?: number;
  style?: object;
}

/** The opening area of a brand: tonal container, generated art behind, content on top. */
export declare function Hero(props: HeroProps): import('react').JSX.Element;

// ---- LeaderRow.d.ts
/**
 * A label, a dotted leader and a trailing value on one line: a price on a menu board, a figure in a summary.
 *
 * The leader takes the eye from the name to its value across a wide gap. A long label wraps and the value stays whole
 * at the end, up to 60% of the row. For a row with an icon, supporting text or a control use `ListItem`.
 *
 * Assistive tech reads the row as one item, "label, value". Pressable only with `onPress`; it is then a button with at
 * least 48dp of height.
 */
export interface LeaderRowProps extends Omit<import('react-native').ViewProps, 'style' | 'children'> {
  label: string;
  /** At the end of the row, in tabular figures. Already formatted: "$24", "45 min". */
  value: string;
  onPress?: () => void;
  /** Replaces what assistive tech says for the row, "label, value". */
  accessibilityLabel?: string;
  /** Spoken after the name, for what pressing the row does. Written as `aria-description` on the web. */
  accessibilityHint?: string;
  /** Web alias for `accessibilityHint`. */
  'aria-description'?: string;
  /** Corner radius of the state layer and focus ring of a pressable row. Default `shape.medium`. */
  radius?: number;
  style?: object;
}

/** Label, dotted leader and trailing value on one line. Pressable only with onPress. */
export declare function LeaderRow(props: LeaderRowProps): import('react').JSX.Element;

// ---- Skeleton.d.ts
export interface SkeletonProps {
  variant?: 'text' | 'circle' | 'rect';
  /** For `text`: line count. The last line is drawn at 60% width. */
  lines?: number;
  width?: number | string;
  height?: number;
  /** For `rect` without a height. */
  aspectRatio?: number;
  style?: object;
}
export interface SkeletonGroupProps {
  label?: string;
  children?: React.ReactNode;
  style?: object;
}
/** Placeholder geometry shaped like the content on its way. The pulse only fades, so it keeps running under reduced motion. */
export declare function Skeleton(props: SkeletonProps): import('react').JSX.Element;
/** The single busy region a screen reader hears; children share one pulse. */
export declare function SkeletonGroup(props: SkeletonGroupProps): import('react').JSX.Element;

// ---- Snackbar.d.ts
export interface SnackbarProps {
  open?: boolean;
  children?: React.ReactNode;
  /** One action only — a second decision under a timer is a dialog, not a snackbar. */
  action?: {label: string; onPress?: () => void};
  showClose?: boolean;
  onDismiss?: () => void;
  /** Declares that the text wrapped: the action drops to its own row and the height goes 48→68. */
  multiline?: boolean;
  /** Sit in the layout rather than pinned to the bottom — for previews and embedded use. */
  inline?: boolean;
  style?: object;
}

export declare function Snackbar(props: SnackbarProps): import('react').JSX.Element;

// ---- SwipeableRow.d.ts
export interface SwipeAction { key: string; label: string; icon: string; destructive?: boolean; onPress?: () => void; }
export interface SwipeableRowProps { children: React.ReactNode; actions: SwipeAction[]; /** A visible button that opens the same actions — for mouse and switch users. */ showMore?: boolean; style?: object; }
/** Swipe to reveal actions — also exposed as accessibility actions, never swipe-only. */
export declare function SwipeableRow(props: SwipeableRowProps): import('react').JSX.Element;

// ---- Timeline.d.ts
export interface TimelineEvent { key: string; title: string; time?: string; body?: string; icon?: string; status?: 'done' | 'current' | 'upcoming' | 'error'; }
export interface TimelineProps { events: TimelineEvent[]; style?: object; }
/** A vertical list of events in order — order progress, history, audit log. */
export declare function Timeline(props: TimelineProps): import('react').JSX.Element;

// ---- Tooltip.d.ts
export interface TooltipProps {
  open?: boolean;
  /** `plain` describes an element and is `role="tooltip"`; `rich` explains and is a `dialog`. */
  variant?: 'plain' | 'rich';
  /** Rich only — a short title above the body. */
  subhead?: string;
  /** Names the rich tooltip's dialog. Defaults to `subhead`; pass one when there is no subhead. */
  accessibilityLabel?: string;
  children?: React.ReactNode;
  /** Rich only — up to two text actions; a plain tooltip cannot hold anything reachable. */
  actions?: {label: string; onPress?: () => void}[];
  /** Points the caret and applies the 8dp offset; actual positioning needs a measured rect. */
  placement?: 'top' | 'bottom' | 'left' | 'right';
  onDismiss?: () => void;
  style?: object;
}

export declare function Tooltip(props: TooltipProps): import('react').JSX.Element;

// ---- Avatar.d.ts
export interface AvatarProps {
  /** Used for the initials, the derived colour and the accessible name. */
  name?: string;
  src?: string;
  /** Material Symbol shown with no image and no name. */
  icon?: string;
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** `circle`, `rounded`, or a `MaterialShape` name. A photo takes a named shape on the web only; on a device it is a circle. */
  shape?: 'circle' | 'rounded' | (string & {});
  /** A theme colour role for the face, with its on-colour for the initials or icon. Omitted, it is derived from `name`. */
  color?: 'primary' | 'secondary' | 'tertiary' | 'error' | 'primaryContainer' | 'secondaryContainer' | 'tertiaryContainer' | 'errorContainer' | 'surfaceContainerHighest';
  status?: 'online' | 'away' | 'busy' | 'offline';
  style?: object;
}
export interface AvatarGroupProps {
  people: {name?: string; src?: string}[];
  max?: number;
  size?: AvatarProps['size'];
  style?: object;
}
/** Image, initials or icon — with colour derived from the name so a person is the same colour everywhere. */
export declare function Avatar(props: AvatarProps): import('react').JSX.Element;
/** Overlapping stack with an "and N more" overflow. */
export declare function AvatarGroup(props: AvatarGroupProps): import('react').JSX.Element;

// ---- Badge.d.ts
export interface BadgeProps {
  /** Omit for the 6dp dot. */
  count?: number | string;
  /** Cap the displayed number — 100 renders '99+' when max is 99. Does not affect the announcement. */
  max?: number;
  /** What the count means, e.g. 'unread messages'. Announced as "3 unread messages". */
  label?: string;
  style?: object;
}

/** Small count or dot marker, usually pinned to an icon. */
export declare function Badge(props: BadgeProps): import('react').JSX.Element;

// ---- Card.d.ts
export interface CardProps {
  variant?: 'elevated' | 'filled' | 'outlined';
  /** Makes the card a Pressable; elevated cards drop to level0 while pressed. */
  onPress?: () => void;
  /**
   * Clip children to the card's radius — needed for edge-to-edge media. Costs a wrapper View,
   * because on iOS `overflow: 'hidden'` and `shadow*` on the same View cancel out.
   */
  clip?: boolean;
  /**
   * Edge-to-edge content above the children, such as a header image. It runs to the card's edges and
   * is clipped to its corners, while the children keep their 16dp padding. Implies `clip`;
   * `null`, `undefined` and `false` mean no media.
   */
  media?: React.ReactNode;
  accessibilityLabel?: string;
  /** Passed through to the underlying element. Web-era call sites rely on it for positioning. */
  className?: string;
  /** Web alias for `accessibilityLabel`. Accepted so a migrating call site keeps its accessible name. */
  'aria-label'?: string;
  style?: object;
  children?: React.ReactNode;
}

/** Surface container for related content — elevated, filled or outlined. */
export declare function Card(props: CardProps): import('react').JSX.Element;

// ---- Type.d.ts
export type TypeVariant =
  | 'displayLarge' | 'displayMedium' | 'displaySmall' | 'headlineLarge' | 'headlineMedium' | 'headlineSmall'
  | 'titleLarge' | 'titleMedium' | 'titleSmall' | 'bodyLarge' | 'bodyMedium' | 'bodySmall' | 'labelLarge'
  | 'labelMedium' | 'labelSmall' | 'displayLargeEmphasized' | 'displayMediumEmphasized'
  | 'displaySmallEmphasized' | 'headlineLargeEmphasized' | 'headlineMediumEmphasized'
  | 'headlineSmallEmphasized' | 'titleLargeEmphasized' | 'titleMediumEmphasized' | 'titleSmallEmphasized'
  | 'bodyLargeEmphasized' | 'bodyMediumEmphasized' | 'bodySmallEmphasized' | 'labelLargeEmphasized'
  | 'labelMediumEmphasized' | 'labelSmallEmphasized';
export type TypeColorRole =
  | 'primary' | 'onPrimary' | 'primaryContainer' | 'onPrimaryContainer' | 'primaryFixed' | 'primaryFixedDim'
  | 'onPrimaryFixed' | 'onPrimaryFixedVariant' | 'inversePrimary' | 'secondary' | 'onSecondary'
  | 'secondaryContainer' | 'onSecondaryContainer' | 'secondaryFixed' | 'secondaryFixedDim'
  | 'onSecondaryFixed' | 'onSecondaryFixedVariant' | 'tertiary' | 'onTertiary' | 'tertiaryContainer'
  | 'onTertiaryContainer' | 'tertiaryFixed' | 'tertiaryFixedDim' | 'onTertiaryFixed'
  | 'onTertiaryFixedVariant' | 'error' | 'onError' | 'errorContainer' | 'onErrorContainer' | 'background'
  | 'onBackground' | 'surface' | 'onSurface' | 'surfaceVariant' | 'onSurfaceVariant' | 'surfaceBright'
  | 'surfaceDim' | 'surfaceContainerLowest' | 'surfaceContainerLow' | 'surfaceContainer'
  | 'surfaceContainerHigh' | 'surfaceContainerHighest' | 'surfaceTint' | 'inverseSurface' | 'inverseOnSurface'
  | 'outline' | 'outlineVariant' | 'shadow' | 'scrim' | 'success' | 'onSuccess' | 'successContainer'
  | 'onSuccessContainer' | 'warning' | 'onWarning' | 'warningContainer' | 'onWarningContainer' | 'info'
  | 'onInfo' | 'infoContainer' | 'onInfoContainer';
export type TypeProps = import('react-native').TextProps & {
  /** The typescale role that sets size, line height, weight and tracking. Default 'bodyLarge'. */
  variant?: TypeVariant;
  /** The scheme color role of the text. Default 'onSurface'. A color outside the scheme goes in `style`. */
  color?: TypeColorRole;
  /** Makes the text a heading. The web keeps the level; a device announces a heading without one. Wins over `role` and `accessibilityRole`. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  ref?: import('react').Ref<any>;
};

/** Text in a typescale role and a scheme color. Other React Native `Text` props pass through. */
export declare function Type(props: TypeProps): import('react').JSX.Element;

// ---- Divider.d.ts
export interface DividerProps {
  /** 'full' spans the container; 'inset' indents both sides 16dp; 'middle-inset' indents the start. */
  variant?: 'full' | 'inset' | 'middle-inset';
  vertical?: boolean;
  style?: object;
}

/** Hairline rule between content. */
export declare function Divider(props: DividerProps): import('react').JSX.Element;

// ---- Icon.d.ts
export interface IconProps {
  /** Material Symbols name, e.g. 'home'. Resolved as a ligature — unreliable on iOS, see prompt. */
  name?: string;
  /** Hex codepoint without the '\u', e.g. 'e88a'. Overrides `name` and always renders. */
  codepoint?: string;
  /** Omit on the web and the cascade sizes the icon contextually; required on native. */
  size?: number;
  /** Omit on the web and the cascade tints the icon contextually; required on native. */
  color?: string;
  /** The filled optical variant. Web only — RN cannot reach the FILL axis. */
  filled?: boolean;
  /**
   * Only pass this when the icon carries meaning no adjacent text already carries. Supplying it makes
   * the icon a labelled image; omitting it hides the icon from assistive tech, which is the right
   * default because the glyph is text and would otherwise leak its ligature name.
   */
  accessibilityLabel?: string;
  /** Web alias for `accessibilityLabel`. */
  'aria-label'?: string;
  style?: object;
  children?: string;
}

/**
 * Material Symbols glyph. Variable axes are not reachable from React Native.
 *
 * Renders a dashed placeholder and warns once when the face is unavailable, rather than silently
 * rendering clipped ligature text.
 */
export declare function Icon(props: IconProps): import('react').JSX.Element;

// ---- ButtonGroup.d.ts
export interface ButtonGroupProps {
  /** One control: a 2dp gap, full outer corners and small inner ones. */
  connected?: boolean;
  /** For every Button and ToggleButton in the group that names no `size` of its own. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** Makes the ToggleButtons with a `value` one choice: one of them (`single`) or any number (`multiple`). */
  selectionMode?: 'single' | 'multiple';
  /** The `value`s that are on. */
  selected?: string[];
  onChange?: (selected: string[]) => void;
  /** Accessible name of the group, read when `selectionMode` is set. */
  accessibilityLabel?: string;
  children?: React.ReactNode;
  style?: object;
}

export declare function ButtonGroup(props: ButtonGroupProps): import('react').JSX.Element;

// ---- Carousel.d.ts
/** `accessibilityLabel` names a selectable item that draws no `label` or `supporting` text; without it such a button
 *  has no name. When set, it replaces the drawn text as the name. */
export interface CarouselItem { key?: string; media?: React.ReactNode; label?: string; supporting?: string; accessibilityLabel?: string; }

export interface CarouselProps {
  items?: CarouselItem[];
  variant?: 'multi-browse' | 'hero' | 'uncontained';
  /** Multi-browse only: `keylines` (default) sizes items large, medium and small; `fixed` gives every item one width. */
  layout?: 'fixed' | 'keylines';
  onSelect?: (item: CarouselItem, index: number) => void;
  label?: string;
  style?: object;
}

export declare function Carousel(props: CarouselProps): import('react').JSX.Element;

export declare const CenteredHeroCarousel: React.FC<CarouselProps>;

export declare const UncontainedCarousel: React.FC<CarouselProps>;

// ---- DatePicker.d.ts
export interface DateSelection { start: string | null; end: string | null; }

export interface DatePickerLabels {
  card: string;
  empty: string;
  previousMonth: string;
  nextMonth: string;
  toKeyboard: string;
  toCalendar: string;
  input: string;
  inputPlaceholder: string;
  /** Help text under the typed-entry field. Defaults to `inputPlaceholder`. */
  inputSupporting?: string;
  /** Error under the typed-entry field when the text is not a real date. */
  invalid: string;
  /** Error under the typed-entry field when `isDayDisabled` blocks the date and gives no reason. */
  unavailable?: string;
  cancel: string;
  confirm: string;
}

export interface DatePickerProps {
  value?: string | Date;
  rangeEnd?: string | Date;
  /** The day marked as today. Defaults to the device's date. For another time zone pass `YYYY-MM-DD`: a `Date` is read in the device's zone. A string that is not a real date is ignored. */
  today?: string | Date;
  range?: boolean;
  mode?: 'calendar' | 'input';
  month?: number;
  year?: number;
  locale?: string;
  firstDayOfWeek?: number;
  labels?: Partial<DatePickerLabels>;
  /** Forces the typed-entry field into its error state, for a rule the picker cannot know (out of range, already booked). */
  error?: boolean;
  /** Error text under the field. Defaults to `labels.invalid`. */
  errorText?: string;
  /** Called once, with the typed text, when it becomes a full-length date that is not a real one. */
  onInvalid?: (text: string) => void;
  /** Truthy disables the day; a string is the reason. A blocked typed date shows it as the error and does not reach `onChange`. */
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  /** In `mode="input"`, typed text that stops being a whole real date reports `start: null` (a range keeps its `end`). */
  onChange?: (selection: DateSelection) => void;
  /** The user moved the calendar to another month. `month` is 0 to 11, as the prop. Not called on mount or on prop changes. */
  onMonthChange?: (year: number, month: number) => void;
  onCancel?: () => void;
  onConfirm?: (selection: DateSelection) => void;
  style?: object;
}

export declare function DatePicker(props: DatePickerProps): import('react').JSX.Element;

export declare const DateRangePicker: React.FC<DatePickerProps>;

// ---- DockedToolbar.d.ts
export interface DockedToolbarProps { children?: React.ReactNode; vibrant?: boolean; style?: object; }

export interface FlexibleBottomAppBarProps {
  children?: React.ReactNode;
  fab?: React.ReactNode;
  arrangement?: 'spaced' | 'centered' | 'start';
  height?: 'medium' | 'large';
  style?: object;
}

export declare function DockedToolbar(props: DockedToolbarProps): import('react').JSX.Element;

export declare function FlexibleBottomAppBar(props: FlexibleBottomAppBarProps): import('react').JSX.Element;

// ---- ExpressiveNavBar.d.ts
export interface ExpressiveNavItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; }

export interface ExpressiveNavBarProps {
  destinations?: ExpressiveNavItem[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function ExpressiveNavBar(props: ExpressiveNavBarProps): import('react').JSX.Element;

// ---- ExpressiveTextField.d.ts
export interface ExpressiveTextFieldProps {
  label?: string;
  value?: string;
  placeholder?: string;
  supporting?: string;
  error?: boolean;
  /** Shown in place of `supporting` while `error` is set, and folded into the announced name. */
  errorText?: string;
  disabled?: boolean;
  shape?: 'rounded' | 'boxy';
  tone?: 'tonal' | 'plain';
  labelPosition?: 'above' | 'inside' | 'cutout';
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  /** Overrides `label` as the announced name. Only needed when the visible label is not the name. */
  accessibilityLabel?: string;
  /** Colour behind the cutout label's notch; default `surface`. */
  labelBackground?: string;
  /** Adds " *" to the label and `aria-required`. */
  required?: boolean;
  style?: object;
}

export declare function ExpressiveTextField(props: ExpressiveTextFieldProps): import('react').JSX.Element;

// ---- FabMenu.d.ts
export interface FabMenuItem { key: string; label: string; icon: React.ReactNode; onPress?: () => void; }

export interface FabMenuProps {
  items?: FabMenuItem[];
  open?: boolean;
  /** Glyph of the trigger while closed. Defaults to `add`. */
  icon?: React.ReactNode;
  /** Glyph while open. Defaults to `icon` turned 45 degrees. */
  closeIcon?: React.ReactNode;
  /** The trigger, Escape or Android's back asked for the other state. */
  onToggle?: () => void;
  /** Accessible name of the trigger and of the menu, the same open and closed. */
  openLabel?: string;
  /** @deprecated No effect. The trigger keeps `openLabel` and announces its expanded state. */
  closeLabel?: string;
  style?: object;
}

export declare function FabMenu(props: FabMenuProps): import('react').JSX.Element;

// ---- LinearWavyProgress.d.ts
export interface LinearWavyProgressProps {
  /** 0–1 for determinate. Omit for the indeterminate form. */
  value?: number;
  amplitude?: number;
  wavelength?: number;
  thickness?: number;
  width?: number;
  style?: object;
}

export interface CircularWavyProgressProps {
  /** 0–1 for determinate. Omit for the indeterminate form. */
  value?: number;
  size?: number;
  amplitude?: number;
  lobes?: number;
  thickness?: number;
  style?: object;
}

/**
 * Linear wavy progress. The active track is a sine wave that scrolls while the process runs and
 * FLATTENS as the bar completes — that flattening is the arrival cue and the reason to use this over
 * the plain indicator. Takes `react-native-svg` through the SVG seam.
 */
export declare function LinearWavyProgress(props: LinearWavyProgressProps): import('react').JSX.Element;

/** A scalloped ring whose wave flattens as it fills. */
export declare function CircularWavyProgress(props: CircularWavyProgressProps): import('react').JSX.Element;

// ---- LoadingIndicator.d.ts
export interface LoadingIndicatorProps {
  size?: number;
  /** Wrap in a primary-container circle — for use over busy surfaces. */
  contained?: boolean;
  color?: string;
  style?: object;
}

export declare function LoadingIndicator(props: LoadingIndicatorProps): import('react').JSX.Element;

// ---- MaterialShape.d.ts
export interface MaterialShapeProps {
  /** Shape name from MATERIAL_SHAPES — 'circle' | 'cookie4' | 'clover8' | 'burst' | 'heart' | … */
  name?: string;
  size?: number;
  color?: string;
  /** Content clipped to the shape instead of filling it. Web only — see the prompt. */
  children?: React.ReactNode;
  accessibilityLabel?: string;
  style?: object;
}

export interface ShapeMorphProps {
  from?: string;
  to?: string;
  /** 0–1. Pass it to drive the morph yourself; omit it and `trigger` animates it. */
  progress?: number;
  /** 'press' and 'loop' work on device; 'hover' only under react-native-web. */
  trigger?: 'press' | 'loop' | 'hover';
  size?: number;
  color?: string;
  duration?: number;
  style?: object;
}

/** A single shape from the Material 3 Expressive shape library, drawn through the SVG seam. */
export declare function MaterialShape(props: MaterialShapeProps): import('react').JSX.Element;

/** Morph between two named shapes — real geometric interpolation, not a radius trick. */
export declare function ShapeMorph(props: ShapeMorphProps): import('react').JSX.Element;

/** Every shape in the library, keyed by name. */
export declare const MATERIAL_SHAPES: Record<string, {r: (t: number) => number; post?: (pts: number[][]) => number[][]}>;
export declare const SHAPE_NAMES: string[];

/** Sample a named shape to normalised points — same count and order for every shape, so any two lerp. */
export declare function shapePoints(name: string): number[][];
/** Linear interpolation between two point sets — this is the morph. */
export declare function lerpPoints(a: number[][], b: number[][], t: number): number[][];
/** Closed cubic path through the points. */
export declare function pointsToPath(pts: number[][], size?: number): string;
/** Named shape → SVG path string at `size`. */
export declare function shapePath(name: string, size?: number): string;

// ---- SearchBar.d.ts
export interface SearchBarProps {
  value?: string;
  placeholder?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  /** Name of the clear button shown while there is text (needs `onChangeText`). Default "Clear search". */
  clearLabel?: string;
  /** Overrides `placeholder` as the announced name. */
  accessibilityLabel?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  style?: object;
}

export declare function SearchBar(props: SearchBarProps): import('react').JSX.Element;

// ---- SegmentedList.d.ts
export interface SegItem { headline: string; supporting?: string; leading?: React.ReactNode; trailing?: React.ReactNode; }

export interface SegmentedListProps {
  items?: SegItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  /** Accessible name of the group. Required in practice when `selectedIndex` is set (an unnamed radiogroup). */
  accessibilityLabel?: string;
  style?: object;
}

export declare function SegmentedList(props: SegmentedListProps): import('react').JSX.Element;

export declare function StaticListItem(props: object): import('react').JSX.Element;

// ---- ShortNavigationBar.d.ts
export interface ShortNavItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; }

export interface ShortNavigationBarProps {
  items?: ShortNavItem[];
  activeKey?: string;
  arrangement?: 'equal-weight' | 'centered';
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function ShortNavigationBar(props: ShortNavigationBarProps): import('react').JSX.Element;

// ---- SplitButton.d.ts
export interface SplitButtonProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined';
  /** The Button sizes, applied to both halves. Defaults to 's', the 40dp baseline. */
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  open?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
  /** Accessible name of the trailing half. Defaults to 'More actions'. */
  moreLabel?: string;
  style?: object;
}

export declare function SplitButton(props: SplitButtonProps): import('react').JSX.Element;

// ---- TimePicker.d.ts
export interface TimePickerLabels {
  card: string;
  hour: string;
  minute: string;
  selectHour: string;
  selectMinute: string;
  unitButton: (label: string, value: string) => string;
  dialNumber: (label: string, value: string) => string;
  am: string;
  pm: string;
  toKeyboard: string;
  toDial: string;
  cancel: string;
  confirm: string;
}

export interface TimePickerProps {
  /** 1-12 on the 12-hour clock, 0-23 on the 24-hour one. */
  hour?: number;
  minute?: number;
  /** Ignored when `hourCycle` is `h23`. */
  period?: 'AM' | 'PM';
  mode?: 'dial' | 'input';
  /** `h12` (default) shows AM/PM; `h23` is the 24-hour clock. */
  hourCycle?: 'h12' | 'h23';
  labels?: Partial<TimePickerLabels>;
  onChange?: (value: {hour: number; minute: number; period: string}) => void;
  onCancel?: () => void;
  /**
   * The source of truth for the chosen time: the normalized value shown when OK is pressed (hour 1-12, or 0-23
   * with `h23`; minute 0-59; AM or PM). With `h23` the hour is already the 24-hour one and `period` only says which
   * half of the day it falls in, so do not add 12 for PM. `onChange` reports the same shape.
   */
  onConfirm?: (value: {hour: number; minute: number; period: string}) => void;
  style?: object;
}

export declare function TimePicker(props: TimePickerProps): import('react').JSX.Element;

// ---- ToggleButton.d.ts
export interface ToggleButtonProps {
  children?: React.ReactNode;
  icon?: React.ReactNode;
  selected?: boolean;
  variant?: 'filled' | 'elevated' | 'tonal' | 'outlined';
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** The corner while unselected, 'round' by default; selected takes the other one. */
  shape?: 'round' | 'square';
  disabled?: boolean;
  onChange?: (selected: boolean) => void;
  /** Names the button to a ButtonGroup with a `selectionMode`, which then owns `selected`. */
  value?: string;
  accessibilityLabel?: string;
  style?: object;
}

export declare function ToggleButton(props: ToggleButtonProps): import('react').JSX.Element;

export declare const ElevatedToggleButton: React.FC<ToggleButtonProps>;

export declare const TonalToggleButton: React.FC<ToggleButtonProps>;

export declare const OutlinedToggleButton: React.FC<ToggleButtonProps>;

// ---- Toolbar.d.ts
export interface ToolbarProps { children?: React.ReactNode; vibrant?: boolean; style?: object; }

export declare function Toolbar(props: ToolbarProps): import('react').JSX.Element;

export interface ToolbarDividerProps { style?: object; }

export declare function ToolbarDivider(props: ToolbarDividerProps): import('react').JSX.Element;

// ---- WideNavigationRail.d.ts
export interface RailItem { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode; }

export interface WideNavigationRailProps {
  items?: RailItem[];
  activeKey?: string;
  expanded?: boolean;
  header?: React.ReactNode;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function WideNavigationRail(props: WideNavigationRailProps): import('react').JSX.Element;

export declare const ModalWideNavigationRail: React.FC<WideNavigationRailProps>;

// ---- Autocomplete.d.ts
export interface AutocompleteOption { label: string; value: string; supporting?: string; }
export interface AutocompleteProps {
  label?: string;
  value?: string;
  options?: AutocompleteOption[];
  onChangeText?: (text: string) => void;
  onSelect?: (option: AutocompleteOption) => void;
  freeSolo?: boolean;
  minChars?: number;
  maxResults?: number;
  filter?: (query: string, options: AutocompleteOption[]) => AutocompleteOption[];
  emptyText?: string;
  /** Spoken count of suggestions. Default "1 suggestion", "2 suggestions"; pass a translation. */
  countText?: (count: number) => string;
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  variant?: 'filled' | 'outlined';
  style?: object;
}
/** A text field that suggests as you type — the WAI-ARIA combobox pattern. */
export declare function Autocomplete(props: AutocompleteProps): import('react').JSX.Element;
/** Accent- and case-insensitive; prefix matches rank above substring matches. */
export declare function defaultFilter(query: string, options: AutocompleteOption[]): AutocompleteOption[];

// ---- BusinessHoursEditor.d.ts
export interface Interval { start: string; end: string; }
export interface DayHours { open: boolean; intervals: Interval[]; }
export interface BusinessHoursEditorProps {
  /** Seven entries, Monday first unless `weekdays` reorders them. */
  value: DayHours[];
  onChange?: (v: DayHours[]) => void;
  weekdays?: string[];
  labels?: {closed?: string; addBreak?: string; copy?: string; endsBefore?: string; overlaps?: string; invalid?: string};
  /** Read-only view: inputs, switches and buttons disabled with the M3 disabled tones. */
  disabled?: boolean;
  style?: object;
}
/** Opening hours per weekday as intervals, with breaks and "copy to weekdays". */
export declare function BusinessHoursEditor(props: BusinessHoursEditorProps): import('react').JSX.Element;
/** Per-interval problem codes, shareable with the server. */
export declare function validateDay(day: DayHours): (null | 'invalid' | 'endsBefore' | 'overlaps')[];

// ---- Checkbox.d.ts
export interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  error?: boolean;
  onChange?: (checked: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

/** Checkbox — 18dp box in a 40dp touch target. Check mark is an Icon glyph. */
export declare function Checkbox(props: CheckboxProps): import('react').JSX.Element;

// ---- ChipInput.d.ts
export interface ChipInputProps { value?: string[]; onChange?: (tags: string[]) => void; label?: string; placeholder?: string; max?: number; /** Invalid tags stay, drawn in the error colour. */ validate?: (tag: string) => boolean; /** M3 disabled tones; chips stay readable, remove buttons hidden. */ disabled?: boolean; supporting?: string; style?: object; }
/** Free-form tags: Enter or comma commits, paste splits, Backspace selects then removes. */
export declare function ChipInput(props: ChipInputProps): import('react').JSX.Element;

// ---- ColorSwatchPicker.d.ts
export interface Swatch { value: string; name: string; }
export interface ColorSwatchPickerProps { swatches: Swatch[]; value?: string; onChange?: (value: string) => void; label?: string; size?: number; style?: object; }
/** Choose from a curated set of named colours; the check contrasts with each swatch. */
export declare function ColorSwatchPicker(props: ColorSwatchPickerProps): import('react').JSX.Element;

// ---- FileUpload.d.ts
export interface UploadFile {
  key: string;
  name: string;
  size?: number;
  status?: 'queued' | 'uploading' | 'done' | 'error';
  /** 0–1. */
  progress?: number;
  error?: string;
}
export interface FileUploadLabels {
  /** The size limit, shown after `accept`. */
  limit?: (maxSizeMB: number, multiple: boolean) => string;
  /** How far an upload is, from 0 to 100. */
  percent?: (percent: number) => string;
  uploaded?: string;
  /** A failed file with no `error` of its own. */
  failed?: string;
  retry?: (name: string) => string;
  remove?: (name: string) => string;
}
export interface FileUploadProps {
  files?: UploadFile[];
  /** Run your platform picker here; the component does not open one. */
  onPick?: () => void;
  onRemove?: (key: string) => void;
  onRetry?: (key: string) => void;
  label?: string;
  /** Human-readable accepted types, shown up front. */
  accept?: string;
  maxSizeMB?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** The built-in words; each defaults to English. */
  labels?: FileUploadLabels;
  /** A file's size. Default: `formatBytes`. */
  formatSize?: (bytes: number) => string;
  style?: object;
}
/** Drop zone plus a per-file list of progress, failure and removal. */
export declare function FileUpload(props: FileUploadProps): import('react').JSX.Element;
export declare function formatBytes(bytes?: number): string;

// ---- MaskedField.d.ts
export interface MaskedFieldProps {
  /** Which document or code format to mask and validate against. */
  format?: 'cpf' | 'cnpj' | 'cep' | 'phoneBR' | 'cnh' | 'pis' | 'tituloEleitor' | 'placa'
    | 'processoCNJ' | 'boleto' | 'iban' | 'card' | 'imei' | 'isbn' | 'gtin' | 'zipUS' | 'ssnUS' | 'postcodeUK';
  value?: string;
  /** Defaults to the format's own label ('CPF', 'IBAN', …). */
  label?: string;
  variant?: 'filled' | 'outlined';
  supporting?: string;
  /** Puts a correctly-formed value in the supporting line. On by default. */
  showExample?: boolean;
  disabled?: boolean;
  required?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Receives the RAW value (digits or alphanumerics) first, the masked string second. */
  onChangeText?: (raw: string, formatted: string) => void;
  /** Fires when validity flips, so a form can gate submission without repeating the check. */
  onValidChange?: (valid: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

/**
 * Text field that masks as you type and verifies the format's real check digits.
 * Complains on blur or at full length, then re-checks every keystroke so the error clears immediately.
 */
export declare function MaskedField(props: MaskedFieldProps): import('react').JSX.Element;

export interface CodeFormatSpec {
  mask: string;
  keyboard: string;
  label: string;
  hint: string;
  example?: string;
  /** Absent or true when the format carries a verifiable check digit; false when only shape is checked. */
  checkDigit?: boolean;
  validate: (value: string) => boolean;
}

/** The format table, for driving a picker or reusing a validator away from the component. */
export declare function useCodeFormats(): Record<string, CodeFormatSpec>;

// ---- NumberStepper.d.ts
export interface NumberStepperProps { value?: number; onChange?: (v: number) => void; min?: number; max?: number; step?: number; label?: string; suffix?: string; disabled?: boolean; style?: object; }
/** A small integer with − and +, and a typeable value clamped on blur. */
export declare function NumberStepper(props: NumberStepperProps): import('react').JSX.Element;

// ---- OTPInput.d.ts
export interface OTPInputProps {
  length?: number;
  value?: string;
  onChangeText?: (code: string) => void;
  /** Fires once when the last character arrives. */
  onComplete?: (code: string) => void;
  alphanumeric?: boolean;
  secure?: boolean;
  error?: boolean;
  errorText?: string;
  label?: string;
  /** `cells` (default): one box per character. `single`: one visible field with letter spacing, better for paste and password managers. */
  variant?: 'cells' | 'single';
  autoFocus?: boolean;
  disabled?: boolean;
  style?: object;
}
/** A one-time code drawn as cells over ONE input, so paste and SMS autofill work. */
export declare function OTPInput(props: OTPInputProps): import('react').JSX.Element;

// ---- PasswordField.d.ts
export interface PasswordFieldProps { value?: string; onChangeText?: (v: string) => void; label?: string; /** 'new' shows the meter and rules and sets the new-password autofill hint. */ mode?: 'current' | 'new'; rules?: {label: string; test: (v: string) => boolean}[]; error?: boolean; errorText?: string; supporting?: string; disabled?: boolean; required?: boolean; autoFocus?: boolean; onSubmitEditing?: (e: unknown) => void; /** Default 'outlined'. */ variant?: 'filled' | 'outlined'; style?: object; }
/** Password with a reveal toggle; strength meter and rules in 'new' mode. */
export declare function PasswordField(props: PasswordFieldProps): import('react').JSX.Element;
/** 0–4, scored on length and character variety. */
export declare function passwordStrength(value?: string): number;
export declare const DEFAULT_RULES: {label: string; test: (v: string) => boolean}[];

// ---- Radio.d.ts
export interface RadioProps {
  selected?: boolean;
  disabled?: boolean;
  /** Error state — both rings and the dot take the error role. */
  error?: boolean;
  onSelect?: () => void;
  accessibilityLabel?: string;
  style?: object;
}

/** Radio button — single-choice, so it takes selected/onSelect rather than a toggle. */
export declare function Radio(props: RadioProps): import('react').JSX.Element;

// ---- RangeSlider.d.ts
export interface RangeSliderProps { value: [number, number]; onChange?: (v: [number, number]) => void; min?: number; max?: number; step?: number; /** Smallest allowed distance between the thumbs. */ minGap?: number; format?: (n: number) => string; labels?: [string, string]; style?: object; }
/** Two thumbs that never cross; each is its own slider for assistive tech. */
export declare function RangeSlider(props: RangeSliderProps): import('react').JSX.Element;

// ---- Rating.d.ts
export interface RatingProps { value?: number; max?: number; onChange?: (v: number) => void; /** Display only: renders halves, not focusable. Default when no onChange. */ readOnly?: boolean; size?: number; /** Review count shown beside a display. */ count?: number; /** What is rated. Names the radio group ("Rating" by default) and comes before the score of a display. */ label?: string; /** The built-in sentences; each defaults to English. */ labels?: RatingLabels; /** BCP 47 tag for the score, spoken and visible. Without it the decimal separator is a point. */ locale?: string; style?: object; }
export interface RatingLabels { /** A display's score; `value` is already formatted, with at most one decimal. */ value?: (value: string, max: number, count?: number) => string; /** Each star of an interactive rating. */ star?: (n: number, max: number) => string; }
/** A score out of N — interactive radio group, or a read-only display with halves. */
export declare function Rating(props: RatingProps): import('react').JSX.Element;

// ---- Select.d.ts
export interface SelectOption { label: string; value: string; }

export interface SelectProps {
  label?: string;
  value?: string;
  options?: SelectOption[];
  supporting?: string;
  /** Error state — field, label and supporting text take the error role. */
  error?: boolean;
  /** Shown in place of `supporting` while `error` is set, and folded into the announced name. */
  errorText?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  /** Shown in the field while nothing is selected. Default "Select". */
  placeholder?: string;
  /** Colour behind the notched label; default `surface`. */
  labelBackground?: string;
  style?: object;
}

/** Menu-backed select. Menu renders inline (RN has no portal in the base library). */
export declare function Select(props: SelectProps): import('react').JSX.Element;

// ---- ServiceSelect.d.ts
export interface Service { id: string; name: string; minutes: number; price?: number; priceFrom?: boolean; description?: string;
  /** The row cannot be toggled. With `multiple`, a chosen one stays chosen; a single choice moves to the row picked instead. */
  disabled?: boolean;
  /** Why, shown under the row and spoken with it. */
  disabledReason?: string;
}
/** Overrides for the built-in copy. Functions, because word order and plurals differ between languages. */
export interface ServiceSelectLabels {
  from?: (price: string) => string;
  count?: (n: number) => string;
  maxReached?: (max: number) => string;
}
export interface ServiceSelectProps {
  services: Service[];
  selected?: string[];
  onChange?: (ids: string[]) => void;
  multiple?: boolean;
  /** ISO 4217. Default BRL. */
  currency?: string;
  locale?: string;
  showTotal?: boolean;
  /** Default: Intl with the currency's own decimals, dropped only when every price is whole. */
  formatPrice?: (amount: number) => string;
  formatDuration?: (minutes: number) => string;
  labels?: ServiceSelectLabels;
  /** With `multiple`, rows that are not chosen are disabled once this many listed services are chosen. Ids that
   *  `services` does not list do not count, so a filtered list can let `selected` go past `max`. */
  max?: number;
  style?: object;
}
/** Service picker with a running duration and price total. */
export declare function ServiceSelect(props: ServiceSelectProps): import('react').JSX.Element;
export declare function formatDuration(minutes: number): string;

// ---- SignaturePad.d.ts
export interface SignaturePadProps {
  /** Receives all strokes as one SVG path string ('' when cleared). */
  onChange?: (svgPath: string) => void;
  height?: number;
  strokeWidth?: number;
  label?: string;
  /** Show a "Type instead" path — the accessible alternative. */
  allowTyped?: boolean;
  onTypeInstead?: () => void;
  style?: object;
}
/** Handwritten signature over the SVG seam; no extra native dependency. */
export declare function SignaturePad(props: SignaturePadProps): import('react').JSX.Element;

// ---- Slider.d.ts
export interface SliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  accessibilityLabel?: string;
  /** Spoken value when the number alone is not enough, e.g. "40 percent". */
  valueText?: string;
  /** Text of the value label shown while the handle is pressed or focused. Defaults to `valueText`, else the number. */
  formatValue?: (value: number) => string;
  style?: object;
}

/** Continuous slider with the Expressive bar handle: tap, drag, arrow keys and the screen-reader swipe all move it. */
export declare function Slider(props: SliderProps): import('react').JSX.Element;

// ---- StaffPicker.d.ts
export interface StaffMember { id: string; name: string; src?: string; role?: string; unavailable?: string; }
export interface StaffPickerProps {
  staff: StaffMember[];
  /** `null` is "Anyone available". */
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  lastStaffId?: string;
  /** Offer "Anyone" as the first choice. With `false`, `selected={null}` means nobody is picked yet. Default `true`. */
  allowAny?: boolean;
  anyLabel?: string;
  /** `group` names the row when it takes focus: `allowAny` false, everyone off and the row overflowing. */
  labels?: {firstFree?: string; yourLast?: string; group?: string};
  style?: object;
}
/** Each professional, after "Anyone" unless `allowAny` is false; the client's last barber is marked, not moved. */
export declare function StaffPicker(props: StaffPickerProps): import('react').JSX.Element;

// ---- Switch.d.ts
export interface SwitchProps {
  value?: boolean;
  disabled?: boolean;
  /** Show an icon in the thumb on both states: close when off, check when on. The off thumb is then 24dp, not 16. */
  icons?: boolean;
  onValueChange?: (value: boolean) => void;
  accessibilityLabel?: string;
  /** Mirror the thumb (on is the left end). Defaults to `I18nManager.isRTL`. */
  rtl?: boolean;
  style?: object;
}

/** M3 switch — thumb grows 16→24dp between off and on (24dp on both with `icons`, 28dp while pressed), driven by a spring. */
export declare function Switch(props: SwitchProps): import('react').JSX.Element;

// ---- TextField.d.ts
export interface TextFieldProps {
  variant?: 'filled' | 'outlined';
  label?: string;
  value?: string;
  placeholder?: string;
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  /** Runs alongside the internal focus handling that drives the floating label, not instead of it. */
  onFocus?: (e: unknown) => void;
  onBlur?: (e: unknown) => void;
  keyboardType?: string;
  secureTextEntry?: boolean;
  multiline?: boolean;
  /** Overrides `label` as the announced name. Only needed when the visible label is not the name. */
  accessibilityLabel?: string;
  /** Extra props for the underlying TextInput — keyboard handlers, ARIA state, autofill hints. Cannot
   *  override `value`, the accessible name or the focus handlers, which the field owns. */
  inputProps?: object;
  /** Passed to the underlying input: what end-to-end tests address the field by. */
  testID?: string;
  /** Focusable and selectable, but not editable. */
  readOnly?: boolean;
  /** Fixed text before the value ("R$"). Shown once the label floats. */
  prefix?: string;
  /** Fixed text after the value ("kg", "/mês"). */
  suffix?: string;
  /** Caps the input and shows an "n/max" counter at the end of the supporting line. */
  maxLength?: number;
  /** Adds " *" to the label and `aria-required`. */
  required?: boolean;
  /** Colour behind the outlined label's notch. Default `surface`; pass the parent's colour on a card or dialog. */
  labelBackground?: string;
  /** Rows a multiline field starts with; it grows with its content. Default 3. */
  numberOfLines?: number;
  /** Adds a clear (×) button while the field has a value and is editable (needs `onChangeText`). */
  clearable?: boolean;
  /** Name of the clear button. Default "Clear". */
  clearLabel?: string;
  autoFocus?: boolean;
  /** Autofill hint: 'email', 'name', 'tel', 'postal-code', 'one-time-code', 'current-password'… */
  autoComplete?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  /** Label of the keyboard's Enter key: 'done', 'next', 'go', 'search', 'send'. */
  returnKeyType?: string;
  onSubmitEditing?: (e: unknown) => void;
  onKeyPress?: (e: unknown) => void;
  style?: object;
}

/** Filled or outlined text field. The label floats on focus or value (M3 rule): inside a filled field,
 *  notched into the outline of an outlined one. Focus is a 3dp indicator drawn as an overlay, so nothing
 *  moves; hover darkens the indicator and adds the 8% state layer on filled fields. Disabled uses the M3
 *  tokens (on-surface 38% content, 4% filled container, 12% outline), not a whole-field fade. Icons passed
 *  without a `color` take the field's state colour. Supporting text is linked with aria-describedby. */
export declare function TextField(props: TextFieldProps): import('react').JSX.Element;

// ---- TimeSlotPicker.d.ts
export interface TimeSlot {
  start: string;
  available?: boolean;
  /** The choice is on its way to the server: a pulsing bar, announced as pending and busy, and pressing it does nothing. It wins over `available: false`. */
  pending?: boolean;
}
export type DayPart = 'morning' | 'afternoon' | 'evening';
export interface TimeSlotPickerProps {
  slots: TimeSlot[];
  selected?: string;
  onSelect?: (start: string) => void;
  /** IANA zone of the SHOP, not the device. */
  timeZone?: string;
  locale?: string;
  /** Drawn under that part of the day, after its times and outside the radio group's items. Return `null` for none. */
  renderFooter?: (part: DayPart) => import('react').ReactNode;
  /** When set, a taken time can be focused and pressed. */
  onPressTaken?: (start: string) => void;
  /** `follow` (default): arrows move and select. `manual`: arrows move focus; Space, Enter or a press selects. */
  selectionMode?: 'follow' | 'manual';
  /** `group` names the whole picker ("Start time"); `taken` and `pending` are added to the name of such a time, and
   *  `takenAction` ("notify me") says what pressing a taken one does, with `onPressTaken`. */
  labels?: {group?: string; morning?: string; afternoon?: string; evening?: string; none?: string; taken?: string; takenAction?: string; pending?: string};
  style?: object;
}
/** Start times grouped by part of day; taken slots stay visible, disabled unless `onPressTaken` is set. */
export declare function TimeSlotPicker(props: TimeSlotPickerProps): import('react').JSX.Element;

// ---- WeekStrip.d.ts
export interface WeekStripDay { date: string; availability?: 'open' | 'few' | 'full' | 'closed' | 'none' | 'unknown'; caption?: string; selectable?: boolean; }
export interface WeekStripProps { days: WeekStripDay[]; selected?: string; onSelect?: (date: string) => void; locale?: string; labels?: Partial<Record<'few' | 'full' | 'closed' | 'none' | 'unknown', string | undefined>>; layout?: 'scroll' | 'fit'; accessibilityLabel?: string; style?: object; }
/** A horizontal strip of the next N days with an availability mark under each. */
export declare function WeekStrip(props: WeekStripProps): import('react').JSX.Element;

// ---- ChamferPanel.d.ts
export interface ChamferPanelProps {
  children?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** 'diagonal' cuts two corners; 'all' cuts four. */
  corners?: 'diagonal' | 'all';
  /** Stroke the bevel in the accent colour. A real stroke, not an overlay. */
  edge?: boolean;
  style?: object;
}

/**
 * Panel with diagonal cut corners, drawn as an SVG polygon. Unlike the web version its
 * `edge` is a real stroke.
 */
export declare function ChamferPanel(props: ChamferPanelProps): import('react').JSX.Element;

// ---- DataReadout.d.ts
export interface DataReadoutProps {
  label?: string;
  value?: string | number;
  unit?: string;
  trend?: {direction: 'up' | 'down'; label: string};
  size?: 'sm' | 'md' | 'lg';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  /** Animate toward changes instead of snapping. Numeric values only. */
  live?: boolean;
  style?: object;
}

/**
 * A live numeric value in the instrument-panel idiom. Needs `fontVariant: ['tabular-nums']`,
 * not the CSS spelling.
 */
export declare function DataReadout(props: DataReadoutProps): import('react').JSX.Element;

// ---- ElasticPress.d.ts
export interface ElasticRowProps {
  children?: React.ReactNode;
  style?: object;
}

export declare function ElasticRow(props: ElasticRowProps): import('react').JSX.Element;

/**
 * Pressing a child scales it down and nudges its neighbours — a real `Animated.spring`
 * here rather than the web's sampled easing.
 */
export declare function ElasticPress(props: ElasticRowProps): import('react').JSX.Element;

// ---- GlassSurface.d.ts
export interface GlassSurfaceProps {
  children?: React.ReactNode;
  /** Full spectral refraction edge instead of the subtle hairline. */
  prism?: boolean;
  /** Deep shadow plus a small glow, so the panel reads as hovering. */
  float?: boolean;
  /** 1–3. Offsets and shadows the panel so a stack reads as separate planes. */
  layer?: 1 | 2 | 3;
  /** Blur strength passed to the native view. Ignored by the fallback. */
  intensity?: number;
  style?: object;
}

/**
 * Translucent container with a refraction edge. Blur needs `expo-blur` or
 * `@react-native-community/blur` through the blur seam; without it the tint opacity rises to keep
 * text readable.
 */
export declare function GlassSurface(props: GlassSurfaceProps): import('react').JSX.Element;

// ---- NeonCard.d.ts
export interface NeonCardProps {
  children?: React.ReactNode;
  accent?: 'primary' | 'secondary' | 'tertiary';
  /** Mirror the diagonal — long corners on the other pair. */
  alt?: boolean;
  /** Render as a pressable, with a press that swaps the diagonal. */
  interactive?: boolean;
  onPress?: () => void;
  style?: object;
}

/**
 * Card with asymmetric corners and accent glow. Android has no coloured shadow, so it falls
 * back to an accent border there.
 */
export declare function NeonCard(props: NeonCardProps): import('react').JSX.Element;

// ---- VariableHeading.d.ts
export interface VariableHeadingProps {
  children?: React.ReactNode;
  /** 'press' animates on touch; 'scroll' maps weight to scroll position; 'none' uses `axes`. */
  trigger?: 'press' | 'scroll' | 'none';
  /** Drive the axes yourself. On native only `wght` is honoured. */
  axes?: {wght: number; wdth?: number; slnt?: number};
  /** On web a `fontFamily` written here wins over Roboto Flex; the brand face on a `typescale` entry does not. A flattened or JSON copy of an entry counts as written. */
  style?: object;
}

/**
 * Display heading whose weight responds to interaction. On native this SNAPS between
 * static weights — RN cannot reach a variable font axis; `wdth` and `slnt` are dropped rather than
 * faked.
 */
export declare function VariableHeading(props: VariableHeadingProps): import('react').JSX.Element;

// ---- Breadcrumbs.d.ts
export interface Crumb { label: string; onPress?: () => void; }
export interface BreadcrumbsProps {
  /** The last item is the current page and is not pressable. */
  items: Crumb[];
  /** Past this, the middle collapses into an expandable "…". */
  maxItems?: number;
  style?: object;
}
/** The current page's place in a deep hierarchy. */
export declare function Breadcrumbs(props: BreadcrumbsProps): import('react').JSX.Element;

// ---- CommandPalette.d.ts
export interface Command { id: string; label: string; group?: string; icon?: string; shortcut?: string; keywords?: string; run?: () => void; }
export interface CommandPaletteProps {
  open: boolean;
  onClose?: () => void;
  commands: Command[];
  /** The words the palette says. Wins over the single props below. */
  labels?: Partial<CommandPaletteLabels>;
  /** @deprecated Use `labels.placeholder`. */
  placeholder?: string;
  /** @deprecated Use `labels.empty`. */
  emptyText?: string;
  /** @deprecated Use `labels.close`. */
  closeLabel?: string;
  /** @deprecated Use `labels.dialog`. */
  label?: string;
  /** @deprecated Use `labels.escapeHint`. */
  escapeHint?: string;
  /** @deprecated Use `labels.results`. */
  resultsText?: (count: number) => string;
  style?: object;
}
export interface CommandPaletteLabels {
  /** Placeholder of the search field. Default "Search commands". */
  placeholder: string;
  /** Shown, and announced, when no command matches. Default "No matching commands". */
  empty: string;
  /** Accessible name of the backdrop button that closes the palette. */
  close: string;
  /** Accessible name of the palette dialog. */
  dialog: string;
  /** Visible hint for the key that closes the palette (hidden from assistive tech). Default "Esc". */
  escapeHint: string;
  /** Announced politely, once typing pauses, for the number of matching commands. Default "1 command", "N commands". */
  results: (count: number) => string;
}
/** ⌘K jump-to and run-a-command, with the combobox keyboard contract. */
export declare function CommandPalette(props: CommandPaletteProps): import('react').JSX.Element | null;

// ---- Menu.d.ts
export interface MenuOption { key: string; label: string; icon?: React.ReactNode; trailing?: string; disabled?: boolean; divider?: boolean; }
export interface MenuProps {
  open?: boolean;
  options?: MenuOption[];
  onSelect?: (key: string) => void;
  style?: object;
}

/** Menu surface (not the anchoring — render in a Modal or inline). Rounded, elevated, scrollable. */
export declare function Menu(props: MenuProps): import('react').JSX.Element;

// ---- NowBar.d.ts
export interface NowBarProps {
  open?: boolean;
  /** What state this is: "Now", "Today 10:30". Also names the region, unless `regionLabel` does. */
  label: string;
  /** Who or what it is about. */
  title: string;
  /** Any short text after the title. Takes the place of the elapsed time. */
  detail?: string;
  /** When it started, an ISO datetime or epoch ms: shows the minutes since then. */
  since?: string | number;
  /** Writes the elapsed minutes. Default: "16 min". */
  formatElapsed?: (minutes: number) => string;
  /** Symbol name, before the label. */
  icon?: string;
  /** Opens the job. Without it the text is only text. */
  onPress?: () => void;
  action?: { label: string; onPress: () => void; icon?: string; accessibilityLabel?: string };
  /** Replaces the spoken name of the text. It has to contain what is drawn. */
  accessibilityLabel?: string;
  regionLabel?: string;
  /** Space for the system's home indicator, when no navigation bar is under it. */
  bottomInset?: number;
  /** Clock in epoch ms. Defaults to `Date.now`. */
  now?: () => number;
  style?: object;
}

/** What is in progress, on every screen: a thin bar above the bottom navigation, with one tonal action. */
export declare function NowBar(props: NowBarProps): import('react').JSX.Element | null;

// ---- NavigationBar.d.ts
export interface NavDestination { key: string; label: string; icon: React.ReactNode; activeIcon?: React.ReactNode; badge?: React.ReactNode; }
export interface NavigationBarProps {
  destinations?: NavDestination[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Names the navigation landmark. Needed when a screen has more than one. */
  accessibilityLabel?: string;
  style?: object;
}

/** Bottom navigation bar, 3–5 destinations. Wrap with the safe-area bottom inset — not self-positioning. */
export declare function NavigationBar(props: NavigationBarProps): import('react').JSX.Element;

// ---- NavigationDrawer.d.ts
export interface DrawerItem { key: string; label: string; icon?: React.ReactNode; badge?: React.ReactNode; }
export interface DrawerSection { header?: string; items: DrawerItem[]; }
export interface NavigationDrawerProps {
  sections?: DrawerSection[];
  activeKey?: string;
  onChange?: (key: string) => void;
  headline?: string;
  /** Names the navigation landmark. Defaults to the headline, else "Navigation". */
  accessibilityLabel?: string;
  style?: object;
}

/** The drawer panel (not the modal scrim/slide — that is a Modal in your app). Full-width pill indicator. */
export declare function NavigationDrawer(props: NavigationDrawerProps): import('react').JSX.Element;

// ---- Pagination.d.ts
export interface PaginationProps {
  /** 1-based. */
  page: number;
  pageCount: number;
  onChange?: (page: number) => void;
  siblings?: number;
  /** "Page 3 of 12" with arrows, for compact windows. */
  compact?: boolean;
  style?: object;
}
/** Page controls with a constant-width window, so buttons never move under the pointer. */
export declare function Pagination(props: PaginationProps): import('react').JSX.Element;
/** The page window Pagination draws: always 2·siblings + 5 slots once the set is long enough. */
export declare function pageWindow(page: number, count: number, siblings?: number): (number | 'gap')[];

// ---- SegmentedButton.d.ts
export interface Segment { key: string; label?: string; icon?: string; }
export interface SegmentedButtonProps {
  segments?: Segment[];
  selected?: string[];
  multiSelect?: boolean;
  disabled?: boolean;
  onChange?: (selected: string[]) => void;
  style?: object;
}

/** Connected row of 2–5 segments, single or multi select. Per-segment radius computed by index. */
export declare function SegmentedButton(props: SegmentedButtonProps): import('react').JSX.Element;

// ---- Stepper.d.ts
export interface Step { label: string; supporting?: string; error?: boolean; }
export interface StepperProps {
  steps: Step[];
  /** Index of the current step; earlier steps are complete. */
  active: number;
  orientation?: 'horizontal' | 'vertical';
  /** Only completed steps and the current one are pressable. */
  onStepPress?: (index: number) => void;
  style?: object;
}
/** Progress through a fixed sequence — checkout, onboarding, a multi-page form. */
export declare function Stepper(props: StepperProps): import('react').JSX.Element;

// ---- Tabs.d.ts
export interface TabItem { key: string; label: string; icon?: React.ReactNode; }
export interface TabsProps {
  variant?: 'primary' | 'secondary';
  tabs?: TabItem[];
  activeKey?: string;
  scrollable?: boolean;
  onChange?: (key: string) => void;
  style?: object;
}

/** Primary (pill indicator) or secondary (full underline) tab bar. Indicator measured via onLayout. */
export declare function Tabs(props: TabsProps): import('react').JSX.Element;

// ---- TopAppBar.d.ts
export interface TopAppBarProps {
  /** `small`/`center` are 64dp with an inline title; `medium` 112dp and `large` 152dp stack it. */
  variant?: 'small' | 'center' | 'medium' | 'large';
  title?: string;
  /** Usually a navigation IconButton — back or menu. */
  leading?: React.ReactNode;
  /** Action IconButtons, right-aligned. */
  trailing?: React.ReactNode;
  /** Content has scrolled under the bar: takes `surfaceContainer` instead of `surface`. */
  scrolled?: boolean;
  style?: object;
}

export declare function TopAppBar(props: TopAppBarProps): import('react').JSX.Element;

// ---- BottomSheet.d.ts
export interface BottomSheetProps {
  open?: boolean;
  /** `standard` coexists with the page (no scrim, no dismiss); `modal` blocks and owns focus. */
  variant?: 'standard' | 'modal';
  /** Shows the drag handle and receives 'expand' | 'collapse'. Omit and no handle renders. */
  onHeightChange?: (intent: 'expand' | 'collapse') => void;
  children?: React.ReactNode;
  /** Optional sticky header row above the scrolling content. */
  header?: React.ReactNode;
  height?: number | string;
  /** Space the home indicator or navigation bar covers, in dp: added below the content. */
  bottomInset?: number;
  onDismiss?: () => void;
  style?: object;
}

export declare function BottomSheet(props: BottomSheetProps): import('react').JSX.Element;

// ---- SideSheet.d.ts
export interface SideSheetProps {
  open?: boolean;
  /** `standard` coexists with the page (no scrim, no dismiss); `modal` blocks and owns focus. */
  variant?: 'standard' | 'modal';
  /** Clamped to the M3 256–400dp range; wider means you want a list-detail pane instead. */
  width?: number;
  headline?: string;
  children?: React.ReactNode;
  /** Action row pinned below a divider at the bottom of the sheet. */
  actions?: React.ReactNode;
  onDismiss?: () => void;
  style?: object;
}

export declare function SideSheet(props: SideSheetProps): import('react').JSX.Element;

// ---- ThemeProvider.d.ts
import type {ReactNode} from 'react';

export interface MdColorScheme {
  primary: string; onPrimary: string; primaryContainer: string; onPrimaryContainer: string;
  secondary: string; onSecondary: string; secondaryContainer: string; onSecondaryContainer: string;
  tertiary: string; onTertiary: string; tertiaryContainer: string; onTertiaryContainer: string;
  error: string; onError: string; errorContainer: string; onErrorContainer: string;
  surface: string; onSurface: string; onSurfaceVariant: string; surfaceVariant: string;
  surfaceDim: string; surfaceBright: string;
  surfaceContainerLowest: string; surfaceContainerLow: string; surfaceContainer: string;
  surfaceContainerHigh: string; surfaceContainerHighest: string;
  outline: string; outlineVariant: string;
  inverseSurface: string; inverseOnSurface: string; inversePrimary: string;
  scrim: string; shadow: string;
  [role: string]: string;
}

export interface MdTheme {
  /** The resolved role map for the active brand and mode. */
  colors: MdColorScheme;
  shape: Record<string, number>;
  typescale: Record<string, {fontSize: number; lineHeight: number; fontWeight: string; letterSpacing: number; fontFamily?: string}>;
  elevation: Record<string, object>;
  motion: {spring: Record<string, {damping: number; stiffness: number; mass: number}>; duration: Record<string, number>};
  state: Record<string, number>;
  /** `brand` is the face of the display, headline and title large roles (their `typescale` entries carry it once you set your own); `plain` is running text. */
  typeface: {brand: string; plain: string; mono: string; variable: string};
  mode: 'light' | 'dark';
  themeSlug: string | null;
  themeName: string;
}

interface ThemeProviderProps {
  /** Brand slug from native/theme/themes.js. Omit for the baseline M3 scheme. */
  theme?: string;
  /** Pin the mode. Omit to follow the OS setting via useColorScheme. */
  mode?: 'light' | 'dark';
  /** Corner radius steps to replace for this subtree, in dp. Not inherited by a nested provider. */
  shape?: Partial<Record<'none' | 'extraSmall' | 'small' | 'medium' | 'large' | 'largeIncreased' | 'extraLarge' | 'extraLargeIncreased' | 'extraExtraLarge' | 'full', number>>;
  /** Text styles merged into the named type roles for this subtree. Not inherited by a nested provider. */
  typescale?: Partial<Record<`${'display' | 'headline' | 'title' | 'body' | 'label'}${'Large' | 'Medium' | 'Small'}${'' | 'Emphasized'}`, Omit<import('react-native').TextStyle, 'fontWeight'> & {fontWeight?: import('react-native').TextStyle['fontWeight'] | (string & {})}>>;
  children?: ReactNode;
}

/** Resolves a brand slug and a mode into one role map and hands it down through context. */
export declare function ThemeProvider(props: ThemeProviderProps): import('react').JSX.Element;

/** Read the resolved theme. Falls back to baseline light when no provider is mounted. */
export declare function useTheme(): MdTheme;

// ---- Calendar.d.ts
/** A calendar event as the caller stores it. Times are ISO strings, epoch ms or Date; all-day uses day keys. */
export interface CalendarEvent {
  id: string | number;
  title?: string;
  /** ISO instant ('2026-11-11T12:00:00-03:00'), epoch ms, Date — or a day key ('2026-11-11') for all-day. */
  start: string | number | Date;
  /** Exclusive end. All-day: the day AFTER the last day ('2026-11-14' ends on the 13th). Defaults to 30 min / 1 day. */
  end?: string | number | Date;
  allDay?: boolean;
  /** RFC 5545 rule: FREQ DAILY|WEEKLY|MONTHLY|YEARLY, INTERVAL, COUNT, UNTIL, BYDAY (2MO, -1FR), BYMONTHDAY (-1), BYMONTH, BYSETPOS, WKST. */
  rrule?: string;
  /** Occurrences removed from the series: ISO instants of their original start, or day keys for all-day series. */
  exdates?: Array<string | number>;
  /** Marks an override of one occurrence: the master's id plus the occurrence's ORIGINAL start. */
  recurringEventId?: string | number;
  originalStart?: string | number;
  /** Wall-clock zone the series repeats in (IANA). Defaults to the calendar's `timeZone`. */
  timeZone?: string;
  calendarId?: string | number;
  /** Hex colour or a role name ('primary' | 'secondary' | 'tertiary' | 'error'); overrides the calendar's. */
  color?: string;
  location?: string;
  description?: string;
  conferenceUrl?: string;
  attendees?: Array<{ name?: string; email?: string; status?: 'accepted' | 'tentative' | 'declined' | 'needsAction' }>;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  visibility?: 'public' | 'private';
  /** Show as "Busy" with no details (someone else's private event). */
  busyOnly?: boolean;
  /** false = read-only: not draggable, no edit/delete. */
  editable?: boolean;
  /** Row in the resource timeline. */
  resourceId?: string | number;
  [extra: string]: unknown;
}
/** An event as rendered: the input plus resolved instants, day keys (end exclusive) and, for a series, its occurrence data. */
export interface CalendarOccurrence extends CalendarEvent {
  key: string; startMs: number; endMs: number; startKey: string; endKey: string; allDay: boolean;
  recurringId?: string; originalStart?: string | number;
}
export type CalendarOp = { op: 'put'; event: CalendarEvent } | { op: 'del'; id: string | number };
export type CalendarView = 'day' | 'days' | 'week' | 'workweek' | 'month' | 'year' | 'list' | 'timeline';

export interface CalendarEventAction { name: string; label: string; disabled?: boolean; }

export interface CalendarProps {
  /** Controlled list. Pair with `onEventsChange`. */
  events?: CalendarEvent[];
  /** Uncontrolled initial list; the calendar keeps its own copy. */
  defaultEvents?: CalendarEvent[];
  /** Every change (and every lazy load) as the next full list plus the ops that produced it. */
  onEventsChange?: (next: CalendarEvent[], info: { ops: CalendarOp[]; label: string }) => void;
  /** Per-event persistence hooks. Return a rejected promise to roll the change back (optimistic UI). */
  onEventCreate?: (event: CalendarEvent) => void | Promise<unknown>;
  onEventChange?: (event: CalendarEvent, info: { previous: CalendarEvent; label: string }) => void | Promise<unknown>;
  onEventDelete?: (event: CalendarEvent) => void | Promise<unknown>;
  onEventClick?: (occurrence: CalendarOccurrence) => void;
  /**
   * React Native only. The actions of one event, e.g. "Reschedule". A screen reader gets the enabled ones as custom
   * actions on the event. Under react-native-web, Shift+F10, the Menu key or a right click on the event opens a menu,
   * which shows disabled ones as disabled. Works with `readOnly`; the consumer handles the action.
   * A month day whose "+N" folds events with actions opens them the same ways (on a device, through one "Event actions"
   * custom action), in a menu grouped by event. So does a time grid "+N" whose press opens no other view.
   */
  eventActions?: (occurrence: CalendarOccurrence) => CalendarEventAction[];
  /** React Native only. An action of `eventActions` was chosen. */
  onEventAction?: (occurrence: CalendarOccurrence, name: string) => void;
  /** Veto before a move/resize/edit is applied: return false (or a promise of false) to refuse. */
  onBeforeEventChange?: (change: { event: CalendarOccurrence; patch: Partial<CalendarEvent>; scope: 'this' | 'following' | 'all' }) => boolean | void | Promise<boolean | void>;
  /** Lazy loading by visible range; results are cached and the neighbouring periods prefetched. */
  loadEvents?: (range: { start: string; end: string; startMs: number; endMs: number }) => Promise<CalendarEvent[]>;
  calendars?: Array<{ id: string | number; name: string; color?: string }>;
  /** Rows for the 'timeline' view; consecutive rows with the same `group` share a header. */
  resources?: Array<{ id: string | number; name: string; group?: string; capacity?: string }>;
  view?: CalendarView; defaultView?: CalendarView; onViewChange?: (view: CalendarView) => void;
  /** React Native only. The views the picker and the keyboard shortcuts offer, in this order (all of them). A `view` not listed shows the first one. A press on a day or "+N" opens a listed view that shows the day with wider columns, or `list`. */
  views?: CalendarView[];
  /** Day key ('YYYY-MM-DD') the view is anchored on. */
  date?: string; defaultDate?: string; onDateChange?: (date: string) => void;
  /** React Native only, month view. The picked day (`YYYY-MM-DD`): drawn filled and announced as selected (by its pressed state with `onDaySelect`, otherwise in its name). Today is then outlined. */
  selectedDate?: string;
  /** React Native only, month view. A press on a day picks it instead of opening it. Not called when the person only moves between months. */
  onDaySelect?: (date: string) => void;
  /** React Native only, month view. `true` or a reason, as on `DatePicker`: the day cannot be pressed, stays reachable by keyboard and screen reader, and the reason is announced. */
  isDayDisabled?: (date: string) => boolean | string | null | undefined;
  /** React Native only, month view. A short text drawn in the day's cell and said in its name, e.g. "4 free". */
  dayDescription?: (date: string) => string | undefined;
  onRangeChange?: (range: { view: CalendarView; start: string; end: string; startMs: number; endMs: number }) => void;
  /** BCP 47. Defaults to 'en'. 'en' and 'pt-BR' strings ship; others format dates natively with English UI text unless `strings` is given. */
  locale?: string;
  /** Mirror the previous/next chevrons, swipe direction and horizontal arrow keys. In React Native it defaults to the computed `direction` of the Calendar's root element on the web (a `dir="rtl"` page mirrors it), and to `I18nManager.isRTL` on a device. Setting the prop does not mirror the layout; `dir="rtl"` on a parent does. */
  rtl?: boolean;
  /** IANA zone the grid is drawn in. Defaults to the browser's. */
  timeZone?: string;
  /** A second hour column, e.g. 'Europe/Lisbon'. Hidden on compact widths. */
  secondaryTimeZone?: string;
  /** 0 = Sunday. Defaults to the locale's first day. */
  weekStart?: number;
  /** Columns of the 'days' view (3 by default). */
  days?: number;
  hideWeekends?: boolean;
  showWeekNumbers?: boolean;
  /** Shaded outside these hours; also the window "next free slot" searches. */
  businessHours?: { days: number[]; start: number; end: number };
  /** Snap for drag, resize and keyboard moves (15). */
  slotMinutes?: number;
  /** Duration of a click-created event (60). */
  defaultDuration?: number;
  /** Pixels per hour (48); +/−, Ctrl+wheel and the toolbar zoom it between 24 and 144. On React Native the time grid grows its hour with the font scale. */
  hourHeight?: number;
  /** React Native only. Shortest event block of a time grid, in dp (48), grown with the font scale. Events too close for it sit side by side; a column with no room for that keeps the title-line height. */
  minEventHeight?: number;
  /** Where the grid opens when today is not in view (8). */
  scrollToHour?: number;
  /** 'BR' (default for pt-BR) computes Brazilian national holidays, Easter-based ones included; a Map<dayKey, {name}> supplies your own; false hides them. */
  holidays?: 'BR' | false | Map<string, { name: string; type?: string }>;
  readOnly?: boolean;
  /** React Native only. `false` never opens the built-in details sheet (true). `onEventClick` still fires. */
  showEventDetails?: boolean;
  /** React Native only. `false` removes the search button and the `/` shortcut (true). */
  searchable?: boolean;
  sidebar?: boolean;
  fab?: boolean;
  /** Height of the whole component (720). */
  height?: number | string;
  density?: 'comfortable' | 'compact';
  hour12?: boolean;
  /** Override any UI string (see CAL_STRINGS in the source). React Native: `dayView` alone also names `dayList` and `dayGo`. */
  strings?: Record<string, unknown>;
  /** Replace the inside of a time-grid event. React Native also uses it for agenda rows (beside the time) and resource bars, and draws its pressed, hover and focus layer over it. */
  renderEvent?: (occurrence: CalendarOccurrence, info: { short: boolean }) => React.ReactNode;
  /** Remember view, zoom, density, sidebar and hidden calendars in localStorage under this key. */
  persistKey?: string;
  /** Mirror view and date in location.hash (#cal=week/2026-11-11) for shareable links. */
  syncUrl?: boolean;
  /** Fixed "now" in epoch ms (tests, screenshots). */
  now?: number;
  reducedMotion?: boolean;
  autoFocus?: boolean;
  className?: string;
  style?: object;
  'aria-label'?: string;
}
/** Full calendar: day, N days, week, work week, month, year heat map, virtualised agenda list and resource timeline. */
export declare function Calendar(props: CalendarProps): import('react').JSX.Element;

/** The pure engine behind Calendar — dates and zones, RRULE, layout, natural language, ICS, free slots, edits. */
export declare const CalendarCore: {
  keyOf(ms: number, tz: string): string;
  dayStart(key: string, tz: string): number;
  fromZoned(y: number, m: number, d: number, h: number, mi: number, tz: string): number;
  zoned(ms: number, tz: string): { y: number; m: number; d: number; h: number; mi: number; s: number; wd: number };
  addDays(key: string, n: number): string;
  viewDays(view: CalendarView, date: string, o?: { weekStart?: number; days?: number; hideWeekends?: boolean }): string[];
  normalize(ev: CalendarEvent, tz: string): CalendarOccurrence;
  expand(ev: CalendarOccurrence, fromMs: number, toMs: number, tz: string): CalendarOccurrence[];
  prepare(events: CalendarEvent[], tz: string): unknown;
  rangeIndex(prepared: unknown, fromMs: number, toMs: number, tz: string): { byDay: Map<string, CalendarOccurrence[]>; all: CalendarOccurrence[] };
  describeRRule(rrule: string, locale?: string): string;
  parseQuick(text: string, nowMs: number, tz: string): { title: string; allDay: boolean; startMs?: number; endMs?: number; startKey: string; location?: string; hasDate: boolean; hasTime: boolean } | null;
  parseGoTo(text: string, todayKey: string): string | null;
  nextFreeSlot(busy: Array<{ startMs: number; endMs: number }>, fromMs: number, minutes: number, o: { tz: string; start?: number; end?: number; days?: number[]; horizon?: number }): number | null;
  holidaysBR(year: number): Map<string, { name: string; type: 'national' | 'optional' | 'observance' }>;
  matchQuery(ev: CalendarEvent, query: string, calendars?: Record<string, { name: string }>): boolean;
  toICS(events: CalendarEvent[], tz: string): string;
  parseICS(text: string, tz: string): CalendarEvent[];
  applyOps(events: CalendarEvent[], ops: CalendarOp[]): { next: CalendarEvent[]; inverse: CalendarOp[] };
  editOccurrence(events: CalendarEvent[], occ: CalendarOccurrence, patch: Partial<CalendarEvent>, scope: 'this' | 'following' | 'all', tz: string): CalendarOp[];
  deleteOccurrence(events: CalendarEvent[], occ: CalendarOccurrence, scope: 'this' | 'following' | 'all'): CalendarOp[];
  eventColors(hex: string, mode: 'light' | 'dark'): { bg: string; fg: string; accent: string };
  contrast(a: string, b: string): number;
  [helper: string]: unknown;
};

export interface FlexibleTopAppBarProps {
  variant?: 'medium' | 'large';
  title: string;
  /** Vertical scroll offset of the content under the bar, in dp. 0 is fully expanded. */
  scrollOffset?: number;
  /** Usually a navigation IconButton. */
  leading?: React.ReactNode;
  /** Action IconButtons. */
  trailing?: React.ReactNode;
  style?: object;
}

export declare function FlexibleTopAppBar(props: FlexibleTopAppBarProps): import('react').JSX.Element;
export declare function MediumFlexibleTopAppBar(props: Omit<FlexibleTopAppBarProps, 'variant'>): import('react').JSX.Element;
export declare function LargeFlexibleTopAppBar(props: Omit<FlexibleTopAppBarProps, 'variant'>): import('react').JSX.Element;

export interface VerticalSliderProps {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Track length in dp. */
  height?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  /** Required name: a slider with no name is announced as just "slider". */
  accessibilityLabel: string;
  /** Spoken value when the number alone is not enough, e.g. "40 percent". */
  valueText?: string;
  /** Text of the value label shown while the handle is pressed or focused. Defaults to `valueText`, else the number. */
  formatValue?: (value: number) => string;
  style?: object;
}

export declare function VerticalSlider(props: VerticalSliderProps): import('react').JSX.Element;

export interface GroupedMenuItem { key: string; label: string; icon?: React.ReactNode; trailing?: string; disabled?: boolean; }
export interface GroupedMenuGroup {
  key: string;
  /** Visible heading, also the group's accessible name. */
  label?: string;
  /** `none`: plain actions. `single`: one choice. `multiple`: independent toggles. */
  selectionMode?: 'none' | 'single' | 'multiple';
  selected?: string[];
  items: GroupedMenuItem[];
}
export interface GroupedMenuProps {
  open?: boolean;
  groups: GroupedMenuGroup[];
  onSelectionChange?: (groupKey: string, selected: string[]) => void;
  onAction?: (itemKey: string, groupKey: string) => void;
  onDismiss?: () => void;
  /** Names the menu for assistive technology. Default "Menu". */
  labels?: { menu?: string };
  style?: object;
}

export declare function GroupedMenu(props: GroupedMenuProps): import('react').JSX.Element;

export interface AppBarAction {
  key: string;
  /** Accessible name and overflow menu text. */
  label: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onPress?: () => void;
}
export interface AppBarRowProps {
  actions: AppBarAction[];
  /** Strings for the overflow button. */
  labels?: { overflow?: string };
  style?: object;
}

export declare function AppBarRow(props: AppBarRowProps): import('react').JSX.Element;

export interface AppBarWithSearchProps {
  /** Shown while the query is empty. */
  placeholder?: string;
  /** The current query; shown in the pill instead of the placeholder when set. */
  query?: string;
  /** Leading content inside the pill. Defaults to a search icon. */
  leading?: React.ReactNode;
  /** Actions or an avatar after the pill. */
  trailing?: React.ReactNode;
  onExpand?: () => void;
  style?: object;
}

export interface ExpandedFullScreenSearchBarProps {
  open?: boolean;
  query?: string;
  placeholder?: string;
  onQueryChange?: (text: string) => void;
  onSubmit?: (text: string) => void;
  /** Back button, Escape, or Android's hardware back. */
  onClose?: () => void;
  /** Search results or suggestions. */
  children?: React.ReactNode;
  labels?: { search?: string; back?: string; clear?: string };
  style?: object;
}

export declare function AppBarWithSearch(props: AppBarWithSearchProps): import('react').JSX.Element;
export declare function ExpandedFullScreenSearchBar(props: ExpandedFullScreenSearchBarProps): import('react').JSX.Element | null;

export interface ToggleFabProps {
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Shown while closed, for example an add icon. */
  icon: React.ReactNode;
  /** Shown while expanded, usually a close icon. Defaults to `icon`, rotated 45 degrees. */
  expandedIcon?: React.ReactNode;
  /** Accessible name, for example "Create". Required: the glyphs carry no text. */
  label: string;
  size?: 'medium' | 'large';
  /** Set when the button controls a menu, so assistive technology announces the popup. */
  controlsMenu?: boolean;
  /** The pressable element, for example to give focus back to it when the menu closes. */
  ref?: React.Ref<any>;
  style?: object;
}

export declare function ToggleFab(props: ToggleFabProps): import('react').JSX.Element;

export interface VerticalDragHandleProps {
  /** Size in dp of the pane before the handle. */
  value: number;
  min?: number;
  max?: number;
  /** Keyboard step in dp. */
  step?: number;
  /** Length of the handle in dp. */
  length?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  /** Fires once when a drag ends. */
  onDragEnd?: (value: number) => void;
  /** Accessible name, for example "Resize list pane". Required. */
  accessibilityLabel: string;
  style?: object;
}

export declare function VerticalDragHandle(props: VerticalDragHandleProps): import('react').JSX.Element;

export interface NavigationSuiteProps {
  destinations: NavDestination[];
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Use a permanent drawer instead of a rail at expanded width. */
  drawerWhenExpanded?: boolean;
  /** Drawer heading, when shown. */
  drawerHeadline?: string;
  /** Names the navigation landmark in all three forms. Needed where the page has another navigation. */
  accessibilityLabel?: string;
  /** Override the measured width, in dp. */
  width?: number;
  /** Override the measured height, in dp. */
  height?: number;
  children?: React.ReactNode;
  style?: object;
}

export declare function NavigationSuite(props: NavigationSuiteProps): import('react').JSX.Element;

export interface VerticalFloatingToolbarProps {
  children?: React.ReactNode;
  vibrant?: boolean;
  /** Primary action shown after the actions, for example a Fab. */
  fab?: React.ReactNode;
  /** Names the toolbar for assistive technology, for example "Editing tools". */
  accessibilityLabel: string;
  style?: object;
}

export declare function VerticalFloatingToolbar(props: VerticalFloatingToolbarProps): import('react').JSX.Element;
export declare function VerticalToolbarDivider(props: { style?: object }): import('react').JSX.Element;

// ---- StatusPill.d.ts
export interface StatusPillProps {
  tone?: 'neutral' | 'success' | 'warning' | 'error' | 'info';
  label: string;
  /** Material Symbol drawn before the label. Decorative. */
  icon?: string;
  /** Replaces the accessible name; ignored when it does not contain the visible label. */
  accessibilityLabel?: string;
  style?: object;
}

export declare function StatusPill(props: StatusPillProps): import('react').JSX.Element;

// ---- SpokenText.d.ts
export interface SpokenTextProps {
  /** What is drawn. */
  shown: string;
  /** What assistive technology says instead. Omit to expose the shown text as it is. */
  spoken?: string;
  style?: object;
}

export interface ScreenReaderOnlyProps {
  children?: React.ReactNode;
}

export declare function SpokenText(props: SpokenTextProps): import('react').JSX.Element;
/** Text nobody sees and everybody hears. A 1dp clipped box, no layout shift. */
export declare function ScreenReaderOnly(props: ScreenReaderOnlyProps): import('react').JSX.Element;
/** Alias of `ScreenReaderOnly`. */
export declare const VisuallyHidden: typeof ScreenReaderOnly;

// ---- FittedText.d.ts
export interface FittedTextProps {
  /** The text to draw. One line only. */
  children: string;
  /** Typescale roles, largest first. Default: displaySmall, headlineLarge, headlineMedium, headlineSmall, titleLarge. */
  roles?: string[];
  /** The last role to step down to; the ladder stops here (inclusive) and truncates beyond it. */
  minRole?: string;
  /** Extra multiplier applied to the type scale. Leave at 1 on device. */
  fontScale?: number;
  /** Color and alignment overrides. Defaults to the `onSurface` color. */
  style?: object;
}

export declare function FittedText(props: FittedTextProps): import('react').JSX.Element;

// ---- ListDetailLayout.d.ts
export interface ListDetailLayoutProps {
  /** The list pane content. */
  list: React.ReactNode;
  /** The detail pane content. At expanded width it is also drawn when nothing is selected (pass a placeholder). */
  detail?: React.ReactNode;
  /** Whether an item is open. On a narrow layout this swaps the list for the detail. */
  selected?: boolean;
  /** Called by the back row of the single-pane detail. */
  onBack?: () => void;
  /** Width in dp from which both panes show. Default 840. */
  breakpoint?: number;
  /** Width of the list pane when both show. Default 360. */
  listWidth?: number;
  /** Accessible name of the back control. Default "Back". */
  backLabel?: string;
  /** Names the list region. Default "List". */
  listLabel?: string;
  /** Names the detail region. Default "Detail". */
  detailLabel?: string;
  /** Override the measured width, in dp. */
  width?: number;
  style?: object;
}

export declare function ListDetailLayout(props: ListDetailLayoutProps): import('react').JSX.Element;

// ---- CopyableText.d.ts
export interface CopyableTextProps {
  /** The text shown and copied. */
  value: string;
  /** What the value is, for example "Support ID". Drawn above the value and added to the button's name. */
  label?: string;
  /** Verb in the button's accessible name. Default "Copy". */
  copyLabel?: string;
  /** Announced after a successful copy. Default "Copied". */
  copiedLabel?: string;
  /** Announced when nothing could be copied. Default "Could not copy". */
  failedLabel?: string;
  /** Runs after the web clipboard attempt. Return false (or throw) to report a failed copy, true for success; returning nothing counts as success unless the web copy failed. On a device this is where the copy happens. */
  onCopy?: (value: string) => void | boolean | Promise<void | boolean>;
  style?: object;
}

export declare function CopyableText(props: CopyableTextProps): import('react').JSX.Element;

// ---- HighlightCard.d.ts
export interface HighlightAction {
  label: string;
  onPress?: () => void;
  /** Symbol name, drawn before the label. */
  icon?: string;
  /** Default: `filled` for the first action, `outlined` for the others. */
  variant?: 'filled' | 'outlined' | 'text';
  disabled?: boolean;
  /** When the label alone does not say what it acts on. It has to contain the label. */
  accessibilityLabel?: string;
}

export interface HighlightCardProps {
  /** What this is: "Next", "Arrived at 10:24". The heading of the block. */
  overline: string;
  /** At the end of the first line, in the accent: "in 12 min", or a node such as a `Countdown`. */
  meta?: React.ReactNode;
  /** The largest text: a time, an amount. One line. */
  headline?: string;
  title?: string;
  /** Lines under the title. */
  supporting?: string[];
  /** The slot, between the supporting and the footer lines. */
  children?: React.ReactNode;
  /** Quieter lines under the slot. */
  footer?: string[];
  /** Something about the data itself, with a way out. */
  notice?: { text: string; icon?: string; action?: { label: string; onPress: () => void } };
  actions?: HighlightAction[];
  /** Still placeholders with the height of the content. */
  loading?: boolean;
  /** Spoken while loading. Default "Loading". */
  loadingLabel?: string;
  /** Level of the overline as a heading on the web. Default 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  style?: object;
}

/** The one thing that matters on a screen now, on `inverseSurface`. What is put inside is drawn for that surface too. */
export declare function HighlightCard(props: HighlightCardProps): import('react').JSX.Element;

// ---- LoadingState.d.ts
export interface LoadingStateProps {
  state: 'loading' | 'error' | 'ready';
  /** Called by the Retry buttons. Without it no Retry button is drawn. */
  onRetry?: () => void;
  /** Time in ms before a loading page counts as slow. 0 turns the slow phase off. Default 8000. */
  slowAfterMs?: number;
  /** Placeholder shown while loading or slow. Default: a rectangle and three text lines. */
  skeleton?: React.ReactNode;
  /** The real content, shown when `state` is `ready`. */
  children?: React.ReactNode;
  labels?: {
    loading?: string;
    slow?: string;
    error?: string;
    ready?: string;
    /** Names the region that takes focus after Retry. Default "Page content". */
    region?: string;
    retry?: string;
    errorHeadline?: string;
    errorBody?: string;
    slowTitle?: string;
  };
  style?: object;
}

export interface ErrorStateProps {
  headline?: string;
  body?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** Tighter spacing, for a card or a section rather than a whole page. */
  compact?: boolean;
  style?: object;
}

export declare function LoadingState(props: LoadingStateProps): import('react').JSX.Element;
export declare function ErrorState(props: ErrorStateProps): import('react').JSX.Element;

// ---- SnackbarHost.d.ts
export interface SnackbarMessage {
  /** Same id updates in place instead of queueing a duplicate. Generated when omitted. */
  id?: string;
  message: string;
  /** Sets the default priority: error 3, warning 2, info 1 (default), success 0. */
  tone?: 'error' | 'warning' | 'info' | 'success';
  /** Overrides the tone's priority. Higher replaces lower. */
  priority?: number;
  action?: { label: string; onPress?: () => void };
  showClose?: boolean;
  multiline?: boolean;
  /** Ms before it goes away; `null` keeps it. Default: the host's `duration`. */
  duration?: number | null;
  /** Called when it leaves because of a timeout, the close control or its action (not when replaced). */
  onDismiss?: (reason: 'timeout' | 'close' | 'action') => void;
}

export interface SnackbarApi {
  /** Shows or queues a message and returns its id. */
  show: (message: SnackbarMessage) => string;
  /** Removes one message by id, or the visible one without an id. */
  dismiss: (id?: string) => void;
  /** Removes everything. */
  clear: () => void;
}

export interface SnackbarHostProps {
  children?: React.ReactNode;
  /** Default ms a message stays. Default 6000; a message with an action stays at least 10000 unless it sets its own `duration`. */
  duration?: number | null;
  /** Accessible name of the close control. Default "Close". */
  closeLabel?: string;
  /** Sit in the layout instead of pinned to the bottom of the host. */
  inline?: boolean;
  style?: object;
}

export declare function SnackbarHost(props: SnackbarHostProps): import('react').JSX.Element;
/** Pass a `scope` to drop the messages you show when the calling component unmounts. */
export declare function useSnackbar(scope?: string): SnackbarApi;
export declare function VerticalFloatingToolbar(props: VerticalFloatingToolbarProps): import('react').JSX.Element;
export declare function VerticalToolbarDivider(props: { style?: object }): import('react').JSX.Element;

// ---- Image.d.ts
interface ImageBaseProps {
  /** A URL or data URI, or a bundled asset from `require()` (a number, or on the web an object with a `uri`). Without one the fallback is drawn. */
  src?: string | number | {uri: string; width?: number; height?: number} | undefined;
  /** A corner of the theme's shape scale. `full` on a square is a circle. Default `medium`. */
  shape?: 'none' | 'extraSmall' | 'small' | 'medium' | 'large' | 'largeIncreased' | 'extraLarge' | 'extraLargeIncreased' | 'extraExtraLarge' | 'full';
  /** Width divided by height. Default 1. */
  aspectRatio?: number;
  /** `cover` (default) fills the box and crops; `contain` shows all of it, for a logo or a QR code. */
  resizeMode?: 'cover' | 'contain';
  /** Replaces the broken image mark. It is part of the image, so keep it free of controls. */
  fallback?: React.ReactNode;
  onLoad?: (() => void) | undefined;
  onError?: (() => void) | undefined;
  style?: object;
}
export type ImageProps = ImageBaseProps & (
  | {
    /** What the picture shows, for a screen reader. */
    accessibilityLabel: string;
    decorative?: false | undefined;
  }
  | {
    /** Says nothing the text around it does not, so it is hidden from assistive tech. */
    decorative: true;
    accessibilityLabel?: string | undefined;
  }
);
/** A picture in a theme shape at a fixed aspect ratio, with a loading placeholder and an error fallback. */
export declare function Image(props: ImageProps): import('react').JSX.Element;
