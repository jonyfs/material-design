import React from 'react';
import {View, StyleSheet, Platform} from '../../rn';
import {webProps} from '../../webStyle';
import {Snackbar} from './Snackbar';
import {snackbarReducer, emptyQueue, type SnackbarTone} from './snackbarQueue.js';
import {messageDuration, consume} from './snackbarTimer.js';

/**
 * One visible snackbar at a time, with a queue and priorities, on top of the plain `Snackbar`.
 *
 * `Snackbar` stays exactly as it was: a controlled view with no timer. Apps that keep their own toast
 * state and render a `Snackbar` per screen keep working. `SnackbarHost` is for the apps that were all
 * rebuilding the same logic next to it: "show this, but an error must not wait behind a confirmation".
 *
 *   <SnackbarHost>             wrap the screen (or app) root once; it renders the snackbar over its content
 *     <Screens />
 *   </SnackbarHost>
 *
 *   const snackbar = useSnackbar();
 *   snackbar.show({message: 'Saved', tone: 'success'});
 *   snackbar.show({message: 'Could not sync', tone: 'error', action: {label: 'Retry', onPress: sync}});
 *
 * The rules are the pure `snackbarReducer` (unit tested): the first message shows at once; a later one with
 * a HIGHER priority replaces it (error 3, warning 2, info 1, success 0, or a number in `priority`); an equal
 * or lower one waits, ordered by priority and then arrival; the same `id` updates in place; dismissing
 * shows the next. Replaced messages are dropped, not re-queued, because a stale "Saved" after an error no
 * longer describes the screen.
 *
 * Scoped toasts. Several apps keep a toast that belongs to one screen and must not outlive it (see the
 * coworking toast: an old Undo must not linger). `useSnackbar('book')` does that: when the component that
 * called the hook unmounts, every message it scoped (visible or waiting) is dropped. Without a scope a
 * message lives until it times out or is dismissed.
 *
 * Timing: `duration` ms (default 6000, `null` keeps it until dismissed or replaced). A message with an
 * action stays at least 10 s unless it sets its own `duration` (M3 gives actions the longest time so they
 * can be reached; see `messageDuration`). The timer restarts when a message becomes visible, including a
 * same-id update. It PAUSES while the pointer is over the snackbar or focus is inside it, and resumes with
 * the time that was left, so a message cannot vanish under the cursor or while a keyboard user is on its
 * action. Escape dismisses the visible message while the pointer is over it or focus is inside it (web), and is ignored otherwise so it cannot close a dialog's Escape. An action press runs its handler and dismisses; the
 * close control dismisses. The bar fades out on the exit duration token (`Snackbar` keeps the last message and action
 * through the exit, and is inert while it leaves); with reduced motion the fade stays and the slide is dropped. The motion-related
 * rule that matters here is that the message never leaves while the user is interacting with it.
 *
 * Accessibility: the live region of `Snackbar` stays mounted for the whole life of the host, empty when
 * nothing shows, so each new message is a change that screen readers announce. `closeLabel` is a prop.
 */
export interface SnackbarMessage {
  /** Same id updates in place instead of queueing a duplicate. Generated when omitted. */
  id?: string;
  message: string;
  /** Sets the default priority: error 3, warning 2, info 1 (default), success 0. */
  tone?: SnackbarTone;
  /** Overrides the tone's priority. Higher replaces lower. */
  priority?: number;
  action?: {label: string; onPress?: () => void};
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
  /** Default ms a message stays. Default 6000; a message with an action stays at least 10000 unless it sets its own. */
  duration?: number | null;
  /** Accessible name of the close control. Default "Close". */
  closeLabel?: string;
  /** Sit in the layout, below the content and start-aligned with a 16 dp gutter, instead of floating over the bottom of the host. The content gives up the room while a message shows, so it never covers a toolbar or button. */
  inline?: boolean;
  style?: object;
}

const Context = React.createContext<{show: SnackbarApi['show']; dismiss: SnackbarApi['dismiss']; clear: SnackbarApi['clear']; dropScope: (scope: string) => void} | null>(null);

const styles = StyleSheet.create({
  host: {flex: 1, position: 'relative'},
  inlineShown: {paddingHorizontal: 16, paddingBottom: 8, alignItems: 'flex-start'},
});

let counter = 0;

export function SnackbarHost({children, duration = 6000, closeLabel = 'Close', inline = false, style}: SnackbarHostProps) {
  const [state, dispatch] = React.useReducer(snackbarReducer, emptyQueue);
  const current = state.current as unknown as (SnackbarMessage & {id: string}) | null;

  const api = React.useMemo(() => ({
    show: (m: SnackbarMessage) => {
      const id = m.id ?? `snackbar-${++counter}`;
      dispatch({type: 'enqueue', item: {...m, id}});
      return id;
    },
    dismiss: (id?: string) => dispatch({type: 'dismiss', id}),
    clear: () => dispatch({type: 'clear'}),
    dropScope: (scope: string) => dispatch({type: 'dropScope', scope}),
  }), []);

  const ms = current ? messageDuration(current, duration) : null;
  /* Pause while hovered or focused. The refs hold the two causes; `paused` is their union as state. */
  const hovered = React.useRef(false);
  const focused = React.useRef(false);
  const [paused, setPaused] = React.useState(false);
  const sync = () => setPaused(hovered.current || focused.current);
  const remaining = React.useRef(0);
  const run = React.useRef('');
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the hover and focus refs and `paused` are cleared together once the message is gone; the refs cannot be written while rendering
    if (!current) { hovered.current = false; focused.current = false; setPaused(false); }
  }, [current]);
  React.useEffect(() => {
    if (!current || ms === null || ms === undefined) return undefined;
    // `shown` changes every time a message becomes visible, so a same-id update starts a fresh run.
    const key = `${current.id}|${state.shown}`;
    if (run.current !== key) { run.current = key; remaining.current = ms; }
    if (paused) return undefined;
    const startedAt = Date.now();
    const id = setTimeout(() => {
      current.onDismiss?.('timeout');
      dispatch({type: 'dismiss', id: current.id});
    }, remaining.current);
    return () => { clearTimeout(id); remaining.current = consume(remaining.current, Date.now() - startedAt); };
  }, [current?.id, state.shown, ms, paused]);

  /* Escape dismisses the visible message only while the pointer is over it or focus is inside it (web). An
     Escape pressed anywhere else is meant for something else, such as a dialog or a menu, and is ignored; so
     is one another handler already used (`defaultPrevented`). */
  React.useEffect(() => {
    if (!current || Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || !(hovered.current || focused.current)) return;
      current.onDismiss?.('close');
      dispatch({type: 'dismiss', id: current.id});
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [current?.id, state.shown]);

  const closeCurrent = (reason: 'close' | 'action') => {
    if (!current) return;
    current.onDismiss?.(reason);
    dispatch({type: 'dismiss', id: current.id});
  };

  return (
    <Context.Provider value={api}>
      <View style={[styles.host, style]}>
        {children}
        {/* A box-none overlay carries the hover and focus handlers: it receives no pointer events itself, but
            enter and leave of its children reach it. Inline hosts sit in the layout, so they get a plain wrapper. */}
        <View
          pointerEvents="box-none"
          style={inline ? (current ? styles.inlineShown : undefined) : StyleSheet.absoluteFill}
          {...webProps({
            onMouseEnter: () => { hovered.current = true; sync(); },
            onMouseLeave: () => { hovered.current = false; sync(); },
            onFocus: () => { focused.current = true; sync(); },
            onBlur: () => { focused.current = false; sync(); },
          })}>
        <Snackbar
          open={!!current}
          inline={inline}
          showClose={!!current?.showClose}
          multiline={!!current?.multiline}
          closeLabel={closeLabel}
          onDismiss={() => closeCurrent('close')}
          action={current?.action ? {label: current.action.label, onPress: () => { current.action?.onPress?.(); closeCurrent('action'); }} : undefined}>
          {current?.message}
        </Snackbar>
        </View>
      </View>
    </Context.Provider>
  );
}

const NOOP: SnackbarApi = {
  show: () => {
    if (typeof console !== 'undefined') console.warn('useSnackbar: no SnackbarHost above this component, the message was not shown.');
    return '';
  },
  dismiss: () => {},
  clear: () => {},
};

/**
 * The host's API. Pass a `scope` to tie the messages you show to the calling component: they are dropped
 * when it unmounts. Without a host it warns once per call and does nothing, so a story or a test that
 * renders a screen alone does not crash.
 */
export function useSnackbar(scope?: string): SnackbarApi {
  const ctx = React.useContext(Context);
  const dropScope = ctx?.dropScope;
  React.useEffect(() => {
    if (!scope || !dropScope) return undefined;
    return () => dropScope(scope);
  }, [scope, dropScope]);
  return React.useMemo(() => {
    if (!ctx) return NOOP;
    return {
      show: (m: SnackbarMessage) => ctx.show(scope ? ({...m, scope} as SnackbarMessage) : m),
      dismiss: ctx.dismiss,
      clear: ctx.clear,
    };
  }, [ctx, scope]);
}
