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
