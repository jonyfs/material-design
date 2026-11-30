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
