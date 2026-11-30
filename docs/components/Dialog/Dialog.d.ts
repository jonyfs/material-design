export interface DialogProps {
  open?: boolean;
  icon?: React.ReactNode;
  headline?: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  /** Stack the action row vertically when two labels would collide — a call-site decision. */
  stackedActions?: boolean;
  onDismiss?: () => void;
  style?: object;
}

/** Dialog surface + scrim (overlay, not a native Modal — wrap in <Modal> in your app). */
export declare function Dialog(props: DialogProps): import('react').JSX.Element;
