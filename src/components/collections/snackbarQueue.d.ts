export type SnackbarTone = 'error' | 'warning' | 'info' | 'success';
export interface QueuedSnackbar {
  id: string;
  priority: number;
  scope?: string;
  [key: string]: unknown;
}
export interface SnackbarQueueState {
  current: QueuedSnackbar | null;
  queue: QueuedSnackbar[];
  /** Counts every time a message becomes the visible one, so a timer can restart for the same id. */
  shown: number;
}
export type SnackbarQueueAction =
  | {type: 'enqueue'; item: {id: string; tone?: SnackbarTone; priority?: number; scope?: string; [key: string]: unknown}}
  | {type: 'dismiss'; id?: string | undefined}
  | {type: 'dropScope'; scope: string}
  | {type: 'clear'};
export const TONE_PRIORITY: Record<SnackbarTone, number>;
export const emptyQueue: SnackbarQueueState;
export function priorityOf(item?: {priority?: number; tone?: string}): number;
export function snackbarReducer(state: SnackbarQueueState, action: SnackbarQueueAction): SnackbarQueueState;
