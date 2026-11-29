import React from 'react';
import {useAppState} from '../_shared';
import type {FitState} from './state';

/** A message that belongs to one screen and, optionally, to the one workout it can undo. */
export interface Toast { screen: string; msg: string; undo?: {id: string} }

/** The toast of `screen` only. It is dropped when that screen unmounts, so an old Undo never lingers. */
export function useToast(screen: string) {
  const [t, set, store] = useAppState<FitState, Toast | null>((s) => s.toast);
  React.useEffect(() => () => { if (store.getState().toast?.screen === screen) store.setState({toast: null}); }, [store, screen]);
  return {toast: t && t.screen === screen ? t : null, clear: () => set({toast: null})};
}
