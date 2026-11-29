/* Typed bridge to the pure CommonJS cores (testable with node:test). Same interop as the Calendar. */
import LayoutModule from './layout';
import NavModule from './nav-core';
import StoreModule from './store-core';
import FixturesModule from './fixtures-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;

export type SizeClass = 'compact' | 'medium' | 'expanded';
export type Device = 'phone' | 'tablet' | 'desktop' | 'auto';
export interface AppLayout { sizeClass: SizeClass; nav: 'bar' | 'rail' | 'drawer'; detail: 'push' | 'pane'; }
export interface Route { screen: string; params?: Record<string, unknown>; title?: string; }
export interface NavState { section: string; stacks: Record<string, Route[]>; }
export type NavAction =
  | {type: 'select'; section: string}
  | {type: 'push'; route: Route}
  | {type: 'replace'; route: Route}
  | {type: 'back'}
  | {type: 'reset'};

export const layout = unwrap<{
  appLayout(width: number): AppLayout;
  deviceWidth(d: Device): number | undefined;
  deviceHeight(d: Device): number | undefined;
}>(LayoutModule);
export const nav = unwrap<{
  initNav(sections: string[]): NavState;
  navReducer(s: NavState, a: NavAction): NavState;
  currentRoute(s: NavState): Route | null;
  canGoBack(s: NavState): boolean;
}>(NavModule);
export interface Store<S extends object> {
  getState(): S;
  setState(p: Partial<S> | ((s: S) => Partial<S>)): void;
  subscribe(l: () => void): () => void;
  reset(): void;
}
export const store = unwrap<{createStore<S extends object>(initial: S): Store<S>}>(StoreModule);
export const fixtures = unwrap<typeof FixturesModule>(FixturesModule);
