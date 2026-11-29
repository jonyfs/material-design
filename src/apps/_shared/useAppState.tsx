import React from 'react';
import {store, type Store} from './core';

const Ctx = React.createContext<Store<any> | null>(null);

/** Gives every screen of one app a shared, tiny store. One provider per app instance (AppShell adds it). */
export function AppStateProvider<S extends object>({initial, children}: {initial: S; children: React.ReactNode}) {
  const ref = React.useRef<Store<S> | null>(null);
  if (!ref.current) ref.current = store.createStore(initial);
  return <Ctx.Provider value={ref.current}>{children}</Ctx.Provider>;
}

/**
 * Read and update the app state: `const [cart, set] = useAppState<Shop, Item[]>((s) => s.cart)`.
 * The selector must return a stable reference (a field, not a fresh array), or the screen re-renders on every change.
 */
export function useAppState<S extends object, R = S>(selector: (s: S) => R = (s) => s as unknown as R) {
  const st = React.useContext(Ctx) as Store<S> | null;
  if (!st) throw new Error('useAppState needs an AppShell or AppStateProvider above it');
  const value = React.useSyncExternalStore(st.subscribe, () => selector(st.getState()));
  return [value, st.setState, st] as const;
}
