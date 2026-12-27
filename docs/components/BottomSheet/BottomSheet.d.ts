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
  /** Merged into the sheet surface. `alignSelf` is ignored: the sheet stays on the bottom edge. */
  style?: object;
}

export declare function BottomSheet(props: BottomSheetProps): import('react').JSX.Element;
