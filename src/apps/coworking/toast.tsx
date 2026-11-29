import React from 'react';
import {useAppNav, useAppState} from '../_shared';
import type {DeskState} from './state';

/** A message that belongs to one screen and, optionally, to one reversible action on one booking. */
export interface Toast { screen: string; msg: string; undo?: {kind: 'book' | 'cancel'; id: string} }

/** The toast of `screen` only. It is dropped when the user leaves that screen, so an old Undo never lingers. */
export function useToast(screen: string) {
  const nav = useAppNav();
  const [t, set] = useAppState<DeskState, Toast | null>((s) => s.toast);
  React.useEffect(() => { if (nav.section !== screen && t?.screen === screen) set({toast: null}); }, [nav.section, t, screen]); // eslint-disable-line react-hooks/exhaustive-deps
  return {toast: t && t.screen === screen ? t : null, clear: () => set({toast: null})};
}

/** Reverts exactly the action that created the toast. Does nothing when that booking is no longer in the expected state. */
export function undoOf(s: DeskState, set: (p: Partial<DeskState>) => void) {
  const u = s.toast?.undo;
  if (!u) return set({toast: null});
  if (u.kind === 'book') set({bookings: s.bookings.filter((b) => b.id !== u.id), toast: null});
  else set({bookings: s.bookings.map((b) => (b.id === u.id && b.status === 'cancelled' ? {...b, status: 'active'} : b)), toast: null});
}
