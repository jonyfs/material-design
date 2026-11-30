export interface DialogProps {
  open?: boolean;
  icon?: React.ReactNode;
  headline?: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** Stack the action row vertically when two labels would collide — a call-site decision. */
  stackedActions?: boolean;
  onDismiss?: () => void;
  /** `alertdialog` for a destructive or urgent confirmation that needs an answer; `dialog` (default) otherwise. */
  role?: 'dialog' | 'alertdialog';
  /** Names the scrim as a dismiss button for assistive technology. Without it the scrim stays hidden from it. */
  dismissLabel?: string;
  /** The control that receives focus on open, for example the safest action. Defaults to the first focusable element. */
  initialFocusRef?: {current: any};
  /** Accessible name of the scrollable body when it overflows. Defaults to the headline, then `Dialog content`; pass your own translation. */
  bodyLabel?: string;
  style?: object;
}

/** Dialog surface + scrim (overlay, not a native Modal — wrap in <Modal> in your app). */
export declare function Dialog(props: DialogProps): import('react').JSX.Element;
