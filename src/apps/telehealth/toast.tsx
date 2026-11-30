import React from 'react';
import {useAppState} from '../_shared';
import type {ClinicState} from './state';

/** A message that belongs to one screen and, optionally, to the one visit action it can undo. */
export interface Toast { screen: string; msg: string; undo?: {kind: 'book'; id: string} | {kind: 'cancel'; id: string; was: 'scheduled' | 'confirmed'} }

/** The toast of `screen` only. It is dropped when that screen unmounts, so an old Undo never lingers. */
export function useToast(screen: string) {
  const [t, set, store] = useAppState<ClinicState, Toast | null>((s) => s.toast);
  React.useEffect(() => () => { if (store.getState().toast?.screen === screen) store.setState({toast: null}); }, [store, screen]);
  return {toast: t && t.screen === screen ? t : null, clear: () => set({toast: null})};
}

/** Reverts exactly the booking or cancellation of the toast; a no-op if that visit is no longer in the expected state. */
export function undoVisit(s: ClinicState, set: (p: Partial<ClinicState>) => void) {
  const u = s.toast?.undo;
  if (!u) return set({toast: null});
  if (u.kind === 'book') set({visits: s.visits.filter((v) => !(v.id === u.id && v.status === 'scheduled')), toast: null});
  else set({visits: s.visits.map((v) => (v.id === u.id && v.status === 'cancelled' ? {...v, status: u.was} : v)), toast: null});
}
