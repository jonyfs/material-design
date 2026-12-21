import React from 'react';
import {BackHandler, Platform} from '../rn';
import {createDismissStack} from './dismissStack';

/* One stack for the app: a Dialog over an AppShell detail has to know about the detail. */
const stack = createDismissStack();

/**
 * Android's hardware back dismisses an open surface (Dialog, modal sheets, CommandPalette, an AppShell detail). These
 * are plain Views, not a native Modal, so without this back would leave the screen under them. With several open,
 * only the one opened last answers. Native only: react-native-web's `BackHandler` logs an error on every call.
 *
 * Inside a native `<Modal>` the platform sends back to the Modal's own `onRequestClose` and never to this hook.
 */
export function useDismissOnBack(open: boolean, onDismiss: (() => void) | undefined): void {
  /* Refs, so a new callback on each render does not register again and jump over surfaces opened later. */
  const dismiss = React.useRef(onDismiss);
  dismiss.current = onDismiss;
  /* Taken while rendering, not in the effect: parents render before their children, effects run after them. */
  const order = React.useRef(0);
  if (open && !order.current) order.current = stack.nextOrder();
  else if (!open) order.current = 0;
  /* A layout effect: a closed surface stops answering in the commit that closes it, so a quick second press goes to the
     next surface instead of dismissing this one again. */
  React.useLayoutEffect(() => {
    if (Platform.OS === 'web' || !open) return undefined;
    const remove = stack.add({order: order.current, dismiss: () => dismiss.current});
    /* One subscription per surface, although each asks the whole stack: that keeps the press ahead of a handler the app
       registered before this surface opened, and behind one it registered after. */
    const sub = BackHandler.addEventListener('hardwareBackPress', () => stack.handleBack());
    return () => {
      sub.remove();
      remove();
    };
  }, [open]);
}
