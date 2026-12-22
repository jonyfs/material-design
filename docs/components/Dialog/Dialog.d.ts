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
  /** `alertdialog` for a destructive or urgent confirmation that needs an answer; `dialog` (default) otherwise. */
  role?: 'dialog' | 'alertdialog';
  /** Basic only. Names the scrim as a dismiss button for assistive technology. Without it the scrim stays hidden from it. */
  dismissLabel?: string;
  /** The control that receives focus on open, for example the safest action. Defaults to the first focusable element. */
  initialFocusRef?: {current: any};
  /** Accessible name of the scrollable body when it overflows. Defaults to the headline, then `Dialog content`; pass your own translation. */
  bodyLabel?: string;
  style?: object;
}

/** Dialog surface + scrim (overlay, not a native Modal — wrap in <Modal> in your app). */
export declare function Dialog(props: DialogProps): import('react').JSX.Element;
