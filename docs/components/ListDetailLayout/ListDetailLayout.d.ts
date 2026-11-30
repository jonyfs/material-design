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
