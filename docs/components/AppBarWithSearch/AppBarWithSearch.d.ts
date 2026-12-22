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
