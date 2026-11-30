export interface SnackbarMessage {
  /** Same id updates in place instead of queueing a duplicate. Generated when omitted. */
  id?: string;
  message: string;
  /** Sets the default priority: error 3, warning 2, info 1 (default), success 0. */
  tone?: 'error' | 'warning' | 'info' | 'success';
  /** Overrides the tone's priority. Higher replaces lower. */
  priority?: number;
  action?: { label: string; onPress?: () => void };
  showClose?: boolean;
  multiline?: boolean;
  /** Ms before it goes away; `null` keeps it. Default: the host's `duration`. */
  duration?: number | null;
  /** Called when it leaves because of a timeout, the close control or its action (not when replaced). */
  onDismiss?: (reason: 'timeout' | 'close' | 'action') => void;
}

export interface SnackbarApi {
  /** Shows or queues a message and returns its id. */
  show: (message: SnackbarMessage) => string;
  /** Removes one message by id, or the visible one without an id. */
  dismiss: (id?: string) => void;
  /** Removes everything. */
  clear: () => void;
}

export interface SnackbarHostProps {
  children?: React.ReactNode;
  /** Default ms a message stays. Default 6000; a message with an action stays at least 10000 unless it sets its own `duration`. */
  duration?: number | null;
  /** Accessible name of the close control. Default "Close". */
  closeLabel?: string;
  /** Sit in the layout instead of pinned to the bottom of the host. */
  inline?: boolean;
  style?: object;
}

export declare function SnackbarHost(props: SnackbarHostProps): import('react').JSX.Element;
/** Pass a `scope` to drop the messages you show when the calling component unmounts. */
export declare function useSnackbar(scope?: string): SnackbarApi;
