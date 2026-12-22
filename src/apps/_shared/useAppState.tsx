import React from 'react';
import {store, select, type Store} from './core';

const Ctx = React.createContext<Store<any> | null>(null);

/**
 * True below a screen that is leaving. Its `useAppState` keeps the value it last showed, so a detail that deletes its
 * record and goes back in one press does not fade out as something else. Writing still reaches the live store.
 * What a closure captured is as old as what is shown: a cleanup or timer that builds on state must use an updater,
 * `set((s) => ...)`, or it undoes writes made since the screen began to leave.
 */
export const LeavingContext = React.createContext(false);

/** Gives every screen of one app a shared, tiny store. One provider per app instance (AppShell adds it). */
export function AppStateProvider<S extends object>({initial, children}: {initial: S; children: React.ReactNode}) {
  const ref = React.useRef<Store<S> | null>(null);
  if (!ref.current) ref.current = store.createStore(initial);
  return <Ctx.Provider value={ref.current}>{children}</Ctx.Provider>;
}

/**
 * Read and update the app state: `const [cart, set] = useAppState<Shop, Item[]>((s) => s.cart)`.
 * The selector may return a fresh object or array (`(s) => s.items.filter(...)`): the result is kept as the
 * same reference while it is shallow-equal to the previous one, so it never loops and re-renders only when
 * its content changes. Pass `isEqual` for a deeper comparison.
 */
export function useAppState<S extends object, R = S>(selector: (s: S) => R = (s) => s as unknown as R, isEqual?: (a: R, b: R) => boolean) {
  const st = React.useContext(Ctx) as Store<S> | null;
  if (!st) throw new Error('useAppState needs an AppShell or AppStateProvider above it');
  const latest = React.useRef({selector, isEqual});
  latest.current = {selector, isEqual};
  const getSnapshot = React.useMemo(
    () => select.makeSnapshotGetter(st, (s: S) => latest.current.selector(s), (a, b) => (latest.current.isEqual ?? select.shallowEqual)(a, b)),
    [st],
  );
  const live = React.useSyncExternalStore(st.subscribe, getSnapshot);
  const leaving = React.useContext(LeavingContext);
  const shown = React.useRef(live);
  const value = leaving ? shown.current : live;
  React.useLayoutEffect(() => { shown.current = value; });
  return [value, st.setState, st] as const;
}
