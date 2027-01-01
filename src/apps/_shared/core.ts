/* Typed bridge to the pure JavaScript cores (testable with node:test). Same interop as the Calendar. */
import LayoutModule from './layout';
import NavModule from './nav-core';
import StoreModule from './store-core';
import FixturesModule from './fixtures-core';
import KeysModule from './keys';
import ValidateModule from './validate';
import SelectModule from './select-core';
import GridModule from './grid-core';
import CountModule from './count-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;

export type SizeClass = 'compact' | 'medium' | 'expanded';
export type Device = 'phone' | 'tablet' | 'desktop' | 'auto';
export interface AppLayout { sizeClass: SizeClass; nav: 'bar' | 'rail' | 'drawer'; detail: 'push' | 'pane'; }
export interface Route { screen: string; params?: Record<string, unknown>; title?: string; }
export interface NavState {
  section: string;
  stacks: Record<string, Route[]>;
  /** The stack the shell's last move asked a controlling app for. */
  pending?: {section: string; stack: Route[]; early?: boolean; arriving?: boolean} | undefined;
}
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
  scrubPer(count: number, per: number, width: number, min?: number): number;
}>(LayoutModule);
export const nav = unwrap<{
  initNav(sections: string[]): NavState;
  navReducer(s: NavState, a: NavAction): NavState;
  currentRoute(s: NavState): Route | null;
  canGoBack(s: NavState): boolean;
  sameRoute(a: Route | null, b: Route | null): boolean;
  syncNav(s: NavState, controlled: {ids: string[]; section?: string | undefined; route?: Route | null | undefined}): NavState;
}>(NavModule);
export interface Store<S extends object> {
  getState(): S;
  setState(p: Partial<S> | ((s: S) => Partial<S>)): void;
  subscribe(l: () => void): () => void;
  reset(): void;
}
export const store = unwrap<{createStore<S extends object>(initial: S): Store<S>}>(StoreModule);
export const fixtures = unwrap<typeof FixturesModule>(FixturesModule);

/** The parts of a web keydown event the shell reads. */
export interface KeyLike {
  key?: string; altKey?: boolean; defaultPrevented?: boolean; target?: unknown;
  preventDefault?: () => void;
}
export const keys = unwrap<{shouldGoBack(e: KeyLike | undefined): boolean}>(KeysModule);
export const validate = unwrap<{
  validateShell(sections: unknown): string[];
  assertRegistered(route: unknown, screens: Record<string, unknown> | undefined): void;
}>(ValidateModule);
export const select = unwrap<{
  shallowEqual(a: unknown, b: unknown): boolean;
  makeSnapshotGetter<S extends object, R>(store: Store<S>, selector: (s: S) => R, isEqual?: (a: R, b: R) => boolean): () => R;
}>(SelectModule);
export const grid = unwrap<{
  keepWidth(prev: number, next: number | undefined): number;
  columnsForWidth(width: number, minItem: number, gap: number): number;
  itemLayout(width: number, minItem: number, gap: number): {ready: boolean; columns: number; itemWidth: number | null};
}>(GridModule);
export const {countLabel} = unwrap<{countLabel(n: number, singular: string, plural?: string): string}>(CountModule);
