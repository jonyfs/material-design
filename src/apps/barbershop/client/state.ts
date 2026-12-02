import React from 'react';
import {useAppState} from '../../_shared';

/** A message that belongs to one screen and, optionally, to one reversible action. */
export interface Toast { screen: string; msg: string; undo?: {kind: 'cancel'; id: string} }

/** What the client changes in a session. The dataset itself never changes (queries memoise on it): this is the overlay. */
export interface ClientState {
  /** Engine appointment ids the client cancelled in this session. */
  cancelled: string[];
  toast: Toast | null;
  prefs: {reminders: boolean; offers: boolean; news: boolean};
  /** Membership id of the favourite barber, `null` = the dataset's. */
  favourite: string | null;
  /** Notification filter on the notifications screen. */
  filter: 'all' | 'reminder' | 'offer' | 'fee';
}
export const initialClientState: ClientState = {cancelled: [], toast: null, prefs: {reminders: true, offers: true, news: false}, favourite: null, filter: 'all'};

/** The toast of `screen` only; it is dropped when that screen unmounts, so an old Undo never lingers. */
export function useToast(screen: string) {
  const [t, set, store] = useAppState<ClientState, Toast | null>((s) => s.toast);
  React.useEffect(() => () => { if (store.getState().toast?.screen === screen) store.setState({toast: null}); }, [store, screen]);
  return {toast: t && t.screen === screen ? t : null, clear: () => set({toast: null})};
}

/** Reverts exactly the action of the current toast. */
export function undoToast(s: ClientState, set: (p: Partial<ClientState>) => void) {
  const u = s.toast?.undo;
  if (!u) return set({toast: null});
  set({cancelled: s.cancelled.filter((id) => id !== u.id), toast: null});
}
