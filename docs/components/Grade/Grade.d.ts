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
  /** Shown when there is no data. */
  emptyText?: string;
  style?: object;
}

/**
 * Data grid with charts in its cells. Numeric columns use tabular figures so decimal points line up;
 * headers carry `aria-sort`; `bar` and `heat` scale against their own column's extent, never a global one.
 */
export declare function Grade(props: GradeProps): import('react').JSX.Element;
