export interface DialogProps {
  open?: boolean;
  icon?: React.ReactNode;
  headline?: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** Stack the action row vertically when two labels would collide — a call-site decision. */
  stackedActions?: boolean;
  onDismiss?: () => void;
  /** Accessible name of the scrollable body when it overflows. Defaults to the headline, then `Dialog content`; pass your own translation. */
  bodyLabel?: string;
  style?: object;
}

/** Dialog surface + scrim (overlay, not a native Modal — wrap in <Modal> in your app). */
export declare function Dialog(props: DialogProps): JSX.Element;
