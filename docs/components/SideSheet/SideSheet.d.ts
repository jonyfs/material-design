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
