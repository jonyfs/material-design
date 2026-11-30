import React from 'react';
import {useAppState} from '../_shared';
import type {GateState} from './state';

/** A message that belongs to one screen and, optionally, to the one order it can undo. */
export interface Toast { screen: string; msg: string; undo?: {kind: 'order'; ids: string[]} }

/** The toast of `screen` only. It is dropped when that screen unmounts, so an old Undo never lingers. */
export function useToast(screen: string) {
  const [t, set, store] = useAppState<GateState, Toast | null>((s) => s.toast);
  React.useEffect(() => () => { if (store.getState().toast?.screen === screen) store.setState({toast: null}); }, [store, screen]);
  return {toast: t && t.screen === screen ? t : null, clear: () => set({toast: null})};
}

/** Cancels the order of the toast, but only while every ticket of it is still valid. */
export function undoOrder(s: GateState, set: (p: Partial<GateState>) => void) {
  const u = s.toast?.undo;
  if (!u) return set({toast: null});
  const mine = s.tickets.filter((t) => u.ids.includes(t.id));
  if (mine.length === u.ids.length && mine.every((t) => t.status === 'valid')) set({tickets: s.tickets.filter((t) => !u.ids.includes(t.id)), toast: {screen: 'event', msg: 'Order cancelled'}});
  else set({toast: {screen: 'event', msg: 'These tickets were already used or refunded, so the order cannot be undone'}});
}
