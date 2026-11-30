import React from 'react';
import SimModule, {type Sim, type Result} from './sim-core';
import {store as storeCore, select, type Store} from '../_shared/core';
import type {AppNav} from '../_shared';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
/** The pure engine (see sim-core.js and its tests). */
export const sim = unwrap<typeof SimModule>(SimModule);
export type {Sim, Result};

export const SEED = 'harbor-pine';
export type Phase = 'login' | 'workspace' | 'app';
export type Overlay = 'none' | 'palette' | 'notifs' | 'profile' | 'reset' | 'logout';

/** A message that belongs to ONE screen and, optionally, to ONE reversible action on ONE record. */
export interface Toast { screen: string; msg: string; undo?: {kind: 'approve' | 'adjust' | 'customer'; id: string; sku?: string; wh?: string; delta?: number} }

export interface LState {
  phase: Phase;
  workspace: string | null;
  sim: Sim;
  live: boolean;
  speed: 1 | 2 | 4;
  toast: Toast | null;
  overlay: Overlay;
  tabs: Record<string, string>;
  density: 'comfortable' | 'compact';
  tourDone: boolean;
  done: Record<string, boolean>;
  tourStep: number;
  leadStage: Record<string, number>;
  perms: Record<string, boolean[]>;
  integrations: Record<string, boolean>;
  profile: {name: string; email: string; color: string; hours: {open: boolean; intervals: {start: string; end: string}[]}[]};
  remember: boolean;
  /** In-memory demo password (never persisted). */
  password: string;
  email: string;
  /** Login form state lives in memory only. Nothing is stored. */
  fails: number;
  lockedUntil: number;
  /** Ticks driven since the demo started, for the status line. */
  ticks: number;
}

export const initialState = (): LState => ({
  phase: 'login', workspace: null, sim: sim.createState(SEED), live: false, speed: 1, toast: null, overlay: 'none',
  tabs: {}, density: 'comfortable', tourDone: false, done: {}, tourStep: 0, leadStage: {}, perms: {}, integrations: {bank: true, tax: true, ship: false, pay: false},
  profile: {name: 'Demo Admin', email: 'demo@harborpine.example.com', color: 'primary', hours: Array.from({length: 7}, (_, i) => ({open: i < 5, intervals: [{start: '08:00', end: '17:00'}]}))}, remember: false, password: 'Ledger!2026', email: '', fails: 0, lockedUntil: 0, ticks: 0,
});

export interface Ctl {
  store: Store<LState>;
  nav: {current: AppNav | null};
  /** Runs an engine action on the current state. Shows its error as a toast on `screen`; returns the result. */
  run(screen: string, fn: (s: Sim) => Result, ok?: (r: Extract<Result, {ok: true}>) => Toast | null): Result;
  say(screen: string, msg: string, undo?: Toast['undo']): void;
  advance(n: number): void;
  setLive(v: boolean): void;
  reset(): void;
  undo(): void;
  set(p: Partial<LState>): void;
}

export function createCtl(start?: Partial<LState>): Ctl {
  const base = initialState();
  const st = storeCore.createStore<LState>(start ? {...base, ...start, sim: sim.tick(base.sim, SEED, 24)} : base);
  const nav: Ctl['nav'] = {current: null};
  const ctl: Ctl = {
    store: st, nav,
    set: (p) => st.setState(p),
    say: (screen, msg, undo) => st.setState({toast: {screen, msg, undo}}),
    run(screen, fn, ok) {
      const r = fn(st.getState().sim) as Result;
      if (r.ok) st.setState({sim: r.state, toast: ok ? ok(r) : st.getState().toast});
      else st.setState({toast: {screen, msg: r.error + (r.blockers ? `: ${r.blockers.join('; ')}` : '')}});
      return r;
    },
    advance(n) {
      const s = st.getState();
      const before = s.sim.counters.ntf;
      const next = sim.tick(s.sim, SEED, n);
      const fresh = next.counters.ntf - before;
      st.setState({sim: next, ticks: s.ticks + n, ...(fresh > 0 && next.notifications[0] ? {toast: {screen: '*', msg: next.notifications[0].msg}} : {})});
    },
    setLive: (v) => st.setState({live: v}),
    reset() { st.setState({sim: sim.tick(sim.createState(SEED), SEED, 24), live: false, toast: {screen: '*', msg: 'Demo data reset'}, ticks: 0, overlay: 'none'}); },
    undo() {
      const s = st.getState();
      const t = s.toast;
      const u = t?.undo;
      if (!t || !u) return;
      // Revert exactly this one action. If the record changed since, do nothing and say so.
      let r: Result | null = null;
      if (u.kind === 'approve') {
        const inv = s.sim.invoices.find((i) => i.id === u.id);
        if (inv && inv.status === 'approved' && inv.paid === 0) r = sim.unapproveInvoice(s.sim, u.id) as Result;
      } else if (u.kind === 'adjust' && u.sku && u.wh && u.delta) {
        r = sim.adjustStock(s.sim, {sku: u.sku, wh: u.wh, delta: -u.delta, reason: 'Undo adjustment'}) as Result;
      } else if (u.kind === 'customer') {
        r = sim.removeCustomer(s.sim, u.id) as Result;
      }
      if (r && r.ok) st.setState({sim: r.state, toast: {screen: t.screen, msg: 'Undone'}});
      else st.setState({toast: {screen: t.screen, msg: 'Nothing to undo: the record has changed since'}});
    },
  };
  return ctl;
}

export const CtlContext = React.createContext<Ctl | null>(null);
export function useCtl(): Ctl {
  const c = React.useContext(CtlContext);
  if (!c) throw new Error('Ledgerline screens need a LedgerlineApp above them');
  return c;
}
/** Reads one slice of the app state. The selector may build a fresh object; shallow-equal results keep their reference. */
export function useL<R>(selector: (s: LState) => R, isEqual?: (a: R, b: R) => boolean): R {
  const {store} = useCtl();
  const latest = React.useRef({selector, isEqual});
  latest.current = {selector, isEqual};
  const get = React.useMemo(
    () => select.makeSnapshotGetter(store, (s: LState) => latest.current.selector(s), (a, b) => (latest.current.isEqual ?? select.shallowEqual)(a, b)),
    [store],
  );
  return React.useSyncExternalStore(store.subscribe, get);
}
/** Reads the engine state (the common case). */
export const useSim = <R,>(f: (s: Sim) => R): R => useL((s) => f(s.sim), Object.is);

/**
 * Advances the engine on a timer while the app is live AND the tab is visible. The interval is cleared on pause,
 * on hide and on unmount. No wall clock is read: the engine has its own.
 */
export function useDriver(ctl: Ctl) {
  const live = useL((s) => s.live && s.phase === 'app');
  const speed = useL((s) => s.speed);
  React.useEffect(() => {
    if (!live || typeof document === 'undefined') return undefined;
    let id: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (id === null && document.visibilityState === 'visible') id = setInterval(() => ctl.advance(1), 3000 / speed); };
    const stop = () => { if (id !== null) { clearInterval(id); id = null; } };
    const onVis = () => (document.visibilityState === 'visible' ? start() : stop());
    document.addEventListener('visibilitychange', onVis);
    start();
    return () => { document.removeEventListener('visibilitychange', onVis); stop(); };
  }, [ctl, live, speed]);
}

/** The toast of `screen` only (or a live-event toast, screen '*'). It is dropped when the screen unmounts. */
export function useToast(screen: string) {
  const ctl = useCtl();
  const t = useL((s) => (s.toast && (s.toast.screen === screen || s.toast.screen === '*') ? s.toast : null), Object.is);
  React.useEffect(() => () => {
    const cur = ctl.store.getState().toast;
    if (cur && cur.screen === screen) ctl.set({toast: null});
  }, [ctl, screen]);
  return t;
}
