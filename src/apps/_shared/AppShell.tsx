import React from 'react';
import {Animated, Easing, I18nManager, View, Text, ScrollView, StyleSheet, Platform, returnTarget, useReducedMotion, useWindowDimensions, type ViewStyle} from '../../rn';
import {isRtlElement} from '../../rtl';
import {easing} from '../../theme/easing.js';
import {webProps} from '../../webStyle';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../../components/core/Icon';
import {Badge} from '../../components/core/Badge';
import {IconButton} from '../../components/buttons/IconButton';
import {Fab} from '../../components/buttons/Fab';
import {TopAppBar} from '../../components/navigation/TopAppBar';
import {NavigationBar} from '../../components/navigation/NavigationBar';
import {NavigationDrawer} from '../../components/navigation/NavigationDrawer';
import {WideNavigationRail} from '../../components/expressive/WideNavigationRail';
import {overlayTravel} from '../../components/overlayDurations.js';
import {useDismissOnBack} from '../../components/useDismissOnBack';
import {useScrollableBody} from '../../components/useScrollableBody';
import {layout, nav, keys, validate, type AppLayout, type KeyLike, type NavAction, type NavState, type Route} from './core';
import {activeNode, focusHeading, focusIsLost, focusNode} from './focus';
import {AppStateProvider, LeavingContext} from './useAppState';
import TransitionModule from './AppShell.transition';

/* Same interop as `core.ts`. */
const {firstScene, nextScene, settle} = ((TransitionModule as {default?: unknown}).default ?? TransitionModule) as typeof TransitionModule;

export interface AppSection {
  id: string;
  label: string;
  /** Material Symbols name. */
  icon: string;
  /** A number shows a count, `true` a dot. */
  badge?: number | boolean;
  /** Screen for this section. It reads navigation through `useAppNav()`. */
  screen: React.ComponentType;
  /** Shown in the app bar instead of the label. */
  title?: string;
  /** Floating action for this section: above the bar on compact, in the rail or drawer on larger sizes. */
  fab?: {icon: string; label: string; onPress: (nav: AppNav) => void};
  /** Trailing app-bar actions for this section. */
  actions?: {icon: string; label: string; onPress?: (nav: AppNav) => void}[];
}
export type DetailScreen = React.ComponentType<{route: Route}>;

export interface AppShellProps {
  /** App name: drawer headline and accessible name of the app region. */
  name: string;
  /** 1 to 5 sections with unique ids; anything else throws a clear error. Every section is a destination; with one, there is no navigation (nor badge). */
  sections: AppSection[];
  /** Detail screens by `route.screen`, opened with `useAppNav().push({screen, params, title})`. Pushing an unregistered screen throws. */
  screens?: Record<string, DetailScreen>;
  /** Initial value of the shared store read by `useAppState`. */
  initialState?: object;
  /** First-paint width before the shell measures itself (story frames pass the device width). */
  width?: number;
  /** The active section id, when the app keeps it (a URL, permissions). An id that is not in `sections` shows the first. */
  section?: string;
  /** Where an uncontrolled shell starts; the first section when omitted. */
  defaultSection?: string;
  /** A press in the shell or `useAppNav().select` asks for another section. A change of `section` does not call it. */
  onSectionChange?: (section: string) => void;
  /**
   * The open detail of the active section, when the app keeps it; `null` for the section itself. Params are plain data,
   * compared by value. A screen that `screens` does not register shows the section.
   */
  route?: Route | null;
  /** The detail an uncontrolled shell opens first, in the starting section. */
  defaultRoute?: Route | null;
  /**
   * Push, replace, back or a change of section by the person asks for another route. A change of `route` does not call it.
   * `section` is the one the route belongs to; one press on a destination can call this and `onSectionChange`, so set
   * `section` and `route` in the same update.
   */
  onRouteChange?: (route: Route | null, section: string) => void;
  /** The shell's own accessible names; each defaults to English. */
  labels?: AppShellLabels;
}

export interface AppShellLabels {
  /** The back button over a pushed detail. */
  back?: string;
  /** The close button of the detail pane. */
  closeDetail?: string;
  /** Name of a section's badge: `hasCount` is false for a dot. */
  badge?: (section: string, hasCount: boolean) => string;
}

export interface AppNav {
  section: string;
  route: Route | null;
  layout: AppLayout;
  canGoBack: boolean;
  select(id: string): void;
  push(route: Route): void;
  replace(route: Route): void;
  back(): void;
}

const NavCtx = React.createContext<AppNav | null>(null);

/** Navigation of the surrounding AppShell: select a section, push or pop a detail route, read the layout. */
export function useAppNav(): AppNav {
  const v = React.useContext(NavCtx);
  if (!v) throw new Error('useAppNav needs an AppShell above it');
  return v;
}

/** Style values that exist only on the web (CSS env(), calc()): returned on the web, empty elsewhere. */
export function webStyle(style: object): ViewStyle {
  return Platform.OS === 'web' ? (style as unknown as ViewStyle) : {};
}

/** Stands for the shell's FAB among the openers: a detail unmounts it, so on back it is another element. */
const FAB = Symbol('fab');

const DRAWER_W = 280;
const PANE_W = 400;

/* M3 shared-axis X: how far a screen travels while it fades. */
const AXIS_TRAVEL = 30;
const ENTER = easing('emphasizedDecelerate', Easing);
const native = Platform.OS !== 'web';

/** The two values of a push or pop. Both run from 1 (nothing has moved) to 0 (at rest) and drive the two screens together. */
function useSharedAxis(scene: {id: number; dir: 1 | -1; leaving: unknown}, container: {current: unknown}, onEnd: (id: number) => void) {
  const {motion} = useTheme();
  const reduced = useReducedMotion();
  const {id, dir} = scene;
  const moving = !!scene.leaving;
  /* New values for each move, made while rendering: the first frame is already in place, with no jump back from the last move. */
  const {travel, fade, sign} = React.useMemo(() => ({
    travel: new Animated.Value(moving ? 1 : 0),
    fade: new Animated.Value(moving ? 1 : 0),
    sign: (isRtlElement(container.current, I18nManager.isRTL) ? -1 : 1) * dir,
  }), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const duration = motion.duration.medium2;
  React.useLayoutEffect(() => {
    if (!moving) return undefined;
    Animated.timing(travel, {toValue: 0, duration, easing: ENTER, useNativeDriver: native}).start();
    Animated.timing(fade, {toValue: 0, duration, easing: Easing.linear, useNativeDriver: native}).start(({finished}: {finished: boolean}) => {
      if (finished) onEnd(id);
    });
    return () => {
      travel.stopAnimation();
      fade.stopAnimation();
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!moving) return {entering: null, leaving: null};
  const px = overlayTravel(AXIS_TRAVEL, reduced) * sign;
  /* The old screen is gone in the first 30%. The new one fades in from the start, not after it: the travel decelerates, so
     most of it is over by then and a later fade would show a screen that no longer moves. */
  return {
    entering: {
      opacity: fade.interpolate({inputRange: [0, 0.4, 1], outputRange: [1, 1, 0]}),
      transform: [{translateX: travel.interpolate({inputRange: [0, 1], outputRange: [0, px]})}],
    },
    leaving: {
      opacity: fade.interpolate({inputRange: [0, 0.7, 1], outputRange: [0, 0, 1]}),
      transform: [{translateX: travel.interpolate({inputRange: [0, 1], outputRange: [-px, 0]})}],
    },
  };
}

/** One screen of the content area. While it leaves it takes no press, focus or Tab stop and is hidden from assistive technology. */
function Layer({leaving = false, target, label, style, children}: {
  leaving?: boolean; target?: {current: unknown} | undefined; label?: string; style: object; children: React.ReactNode;
}) {
  const node = React.useRef<any>(null);
  /* `inert` by hand: react-native-web does not pass the prop on, and `aria-hidden` alone leaves the Tab stops. */
  React.useLayoutEffect(() => {
    node.current?.toggleAttribute?.('inert', leaving);
  }, [leaving]);
  /* The role by hand too: react-native-web draws a region as another element (`section`), so a detail that becomes the
     pane, which is no region, would be mounted again and lose its state. */
  const region = label !== undefined;
  React.useLayoutEffect(() => {
    if (region) node.current?.setAttribute?.('role', 'region');
    else node.current?.removeAttribute?.('role');
  }, [region]);
  return (
    <Animated.View
      ref={(n: unknown) => { node.current = n; if (target) target.current = n; }}
      testID="shell-layer"
      {...(region ? {accessibilityLabel: label, ...(native ? {role: 'region' as const} : null)} : null)}
      pointerEvents={leaving ? 'none' : undefined}
      accessibilityElementsHidden={leaving}
      importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
      {...webProps(leaving ? {'aria-hidden': true} : {})}
      style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * A leaving detail still renders. `useAppState` keeps what it last showed (`LeavingContext`), but a screen may read a record
 * that is gone from somewhere else. An error there drops the screen, which was on its way out; an error of the shown
 * detail goes on to the app's own boundary.
 */
class LeavingGuard extends React.Component<{leaving: boolean; children: React.ReactNode}, {failed: {error: unknown} | null}> {
  override state = {failed: null as {error: unknown} | null};
  static getDerivedStateFromError(error: unknown) {
    return {failed: {error}};
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    if (!this.props.leaving) throw this.state.failed.error;
    return null;
  }
}

/** Same depth and same top route, by screen and params: an app may answer with its own title. */
function samePlaceInStack(a: Route[], b: Route[]) {
  const place = (r: Route | undefined) => (r ? {screen: r.screen, ...(r.params ? {params: r.params} : null)} : null);
  return a.length === b.length && nav.sameRoute(place(a[a.length - 1]), place(b[b.length - 1]));
}

const englishBadge = (section: string, hasCount: boolean) => (hasCount ? `in ${section}` : `New in ${section}`);

function badgeNode(b: AppSection['badge'], label: string, name: NonNullable<AppShellLabels['badge']>) {
  if (b === undefined || b === false) return undefined;
  return <Badge count={b === true ? undefined : b} label={name(label, b !== true)} />;
}

export function AppShell({
  name, sections, screens = {}, initialState = {}, width, section, defaultSection, onSectionChange, route: routeProp, defaultRoute, onRouteChange, labels = {},
}: AppShellProps) {
  const {back: backLabel = 'Back', closeDetail = 'Close detail', badge = englishBadge} = labels;
  const problems = validate.validateShell(sections);
  if (problems.length) throw new Error(`AppShell "${name}": ${problems.join(' ')}`);
  const {colors, typescale} = useTheme();
  const win = useWindowDimensions();
  const [measured, setMeasured] = React.useState<number | undefined>(undefined);
  const w = measured ?? width ?? win.width;
  const lay = layout.appLayout(w);
  const ids = sections.map((s) => s.id);
  /* A route that no screen draws (a stale or mistyped URL) is the section itself. */
  const known = (r: Route | null | undefined) => (r && !Object.prototype.hasOwnProperty.call(screens, r.screen) ? null : r);
  const [stored, setStored] = React.useState(() => nav.syncNav(nav.initNav(ids), {ids, section: section ?? defaultSection, route: known(routeProp ?? defaultRoute)}));
  // Laid over what the shell keeps while rendering, so no frame shows the old place.
  const state = nav.syncNav(stored, {ids, section, route: known(routeProp)});
  if (state !== stored) setStored(state);
  const route = nav.currentRoute(state);
  const active = sections.find((s) => s.id === state.section) ?? sections[0];
  const Section = active.screen;
  const Detail = route ? screens[route.screen] : undefined;
  const showDetail = !!route && !!Detail;

  // Latest state and screens for the stable callbacks below, and the elements that invoked each pushed route.
  /* `state` is the place as last asked for, `kept` what the shell stores; both restart from the screen on every render. */
  const props = {state, shown: state, kept: state, screens, ids, section, routeProp, onSectionChange, onRouteChange};
  const live = React.useRef(props);
  live.current = props;

  /* One move asked for in the shell: tell the app, and keep only the parts it does not control. */
  const move = (action: NavAction) => {
    const now = live.current;
    const cur = now.state;
    const next = nav.navReducer(cur, action);
    if (next === cur) return;
    const sectionMoved = next.section !== cur.section;
    const to = nav.currentRoute(next);
    const base = now.kept;
    const kept = {...(now.routeProp === undefined ? next : base), section: now.section === undefined ? next.section : base.section};
    if (now.routeProp !== undefined) {
      const arriving = now.section === undefined && next.section !== now.shown.section;
      kept.pending = {section: next.section, stack: next.stacks[next.section]!, ...(arriving ? {arriving} : null)};
    }
    const prev = askedStack.current;
    // Moves of one press share what was rendered: the app may take their routes one at a time.
    const passed = prev && prev.shown === now.shown ? prev.routes : [now.routeProp ?? null];
    askedStack.current = {section: next.section, stack: next.stacks[next.section]!, shown: now.shown, routes: [...passed, to]};
    // A second move in the same press starts from what this one asked for.
    now.state = next;
    now.kept = kept;
    // A new object even when nothing is kept: the render puts `live` back to what the app accepted.
    setStored(kept);
    if (sectionMoved) now.onSectionChange?.(next.section);
    // Two sections may show equal routes: the one gone to is still named, for an app that writes both from here.
    if (!nav.sameRoute(nav.currentRoute(cur), to) || (sectionMoved && to)) now.onRouteChange?.(to, next.section);
  };
  const invokers = React.useRef(new Map<string, unknown>());
  const rootRef = React.useRef<React.ComponentRef<typeof View>>(null);
  // The stack the last move in the shell asked for, until the app answers. `shown` is what was rendered when it asked, and
  // `routes` the app's `route` then, followed by every route asked for from it.
  const askedStack = React.useRef<{section: string; stack: Route[]; shown: NavState; routes: (Route | null)[]; early?: boolean} | null>(null);
  const detailRef = React.useRef<unknown>(null);
  const sectionRef = React.useRef<unknown>(null);
  const barRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const fabNode = React.useRef<unknown>(null); // the FAB last on screen; kept when it unmounts
  const depth = state.stacks[state.section].length;

  const api = React.useMemo<AppNav>(() => ({
    section: state.section, route, layout: lay, canGoBack: showDetail,
    select: (id) => { if (live.current.ids.includes(id)) move({type: 'select', section: id}); },
    push: (r) => {
      validate.assertRegistered(r, live.current.screens);
      const cur = live.current.state;
      invokers.current.set(`${cur.section}:${cur.stacks[cur.section].length}`, activeNode());
      move({type: 'push', route: r});
    },
    replace: (r) => { validate.assertRegistered(r, live.current.screens); move({type: 'replace', route: r}); },
    back: () => move({type: 'back'}),
  }), [state, route, showDetail, lay.sizeClass]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus: on push move it to the detail; on back return it to the element that opened it. A replace that removes the
  // focused element moves it to the new detail. Section switches are not managed.
  const at = JSON.stringify([route?.screen, route?.params]);
  const seen = React.useRef({section: state.section, depth, at});
  React.useEffect(() => {
    const p = seen.current;
    seen.current = {section: state.section, depth, at};
    // A refused move never becomes the stack shown, so it counts for nothing later.
    const stack = state.stacks[state.section]!;
    // As asked for in its section, or its route there ahead of the section.
    const last = askedStack.current;
    const asked = !!last && (state.section === last.section ? samePlaceInStack(last.stack, stack)
      : state.section === last.shown.section && routeProp !== undefined && samePlaceInStack(last.stack.slice(-1), routeProp ? [routeProp] : []));
    if (p.section !== state.section) return;
    // A screen the app opened has no opener here: one kept from a refused push is not it.
    if (!asked && depth > p.depth) invokers.current.delete(`${state.section}:${p.depth}`);
    // The app changed its `route` while the person was elsewhere on the page: their focus stays.
    const root = rootRef.current as unknown as Element | null;
    if (routeProp !== undefined && !asked && !focusIsLost() && root && !root.contains(activeNode() as Node)) return;
    if (depth > p.depth) {
      // Pushed from a menu or palette that closed in the same press: its item goes away, so remember what opened it.
      const key = `${state.section}:${p.depth}`;
      const opener = returnTarget(invokers.current.get(key) as HTMLElement | null);
      invokers.current.set(key, opener && opener === fabNode.current ? FAB : opener);
      focusNode(detailRef.current);
    } else if (depth < p.depth) {
      const key = `${state.section}:${depth}`;
      // Back to a detail: its controls are new, so the one that pushed is gone. The screen itself takes focus.
      const opener = invokers.current.get(key);
      const back = focusNode(opener === FAB ? fabNode.current : opener) || focusNode(detailRef.current);
      invokers.current.delete(key);
      // Back to a section whose opener is gone (its record deleted, or the section mounted again): the section's title.
      if (!back && focusIsLost() && !focusHeading(barRef.current)) focusNode(sectionRef.current);
    } else if (depth && at !== p.at && focusIsLost()) {
      focusNode(detailRef.current);
    }
  }, [state.section, depth, at]);

  // The app has answered the last move once it shows the place asked for, goes to a third section, or gives a `route`
  // the move did not pass through; a `null` in the section asked for is no such route. Its sections and stacks say less:
  // a section may arrive before its route, and shows its root or the old route until then. Forgotten after the effect above has read it, so the same place set by the app later
  // is the app's move. On every render: a replace changes no section or depth.
  React.useEffect(() => {
    const last = askedStack.current;
    if (!last) return;
    const taken = state.section === last.section && samePlaceInStack(last.stack, state.stacks[last.section]!);
    const third = state.section !== last.shown.section && state.section !== last.section;
    const top = (r: Route | null) => (r ? [r] : []);
    const rootFirst = known(routeProp) === null && state.section === last.section && last.section !== last.shown.section;
    // A section shown at its root and left again is done with: the app going back there later is its own move.
    const left = !!last.early && state.section !== last.section;
    if (rootFirst) last.early = true;
    const another = routeProp !== undefined && !rootFirst && !last.routes.some((r) => samePlaceInStack(top(r), top(routeProp)));
    if (taken || third || left || another) askedStack.current = null;
  });

  // The layout changed under an open detail: what stood for the detail (the pane's title, or the pushed screen) may have
  // had focus and be gone, or be only a box around the new one. Focus inside the detail stays where it is.
  React.useEffect(() => {
    const at = activeNode() as Element | null;
    if (detailRef.current && (focusIsLost() || at?.contains(detailRef.current as Node))) focusNode(detailRef.current);
  }, [lay.detail]);

  const destinations = sections.slice(0, 5).map((s) => ({key: s.id, label: s.label, icon: <Icon name={s.icon} />, badge: badgeNode(s.badge, s.label, badge)}));
  // One destination is not a navigation: no bar, rail or drawer, and the FAB floats over the content.
  const navKind = sections.length === 1 ? null : lay.nav;

  // Web only: Escape or Alt+ArrowLeft goes back, unless the key comes from a text field or an open overlay,
  // or another widget already handled it. Focus order is DOM order: navigation first, then content.
  const onKeyDown = (e: KeyLike) => {
    if (api.canGoBack && keys.shouldGoBack(e)) {
      e.preventDefault?.();
      api.back();
    }
  };
  // Android's hardware back does the same, in the pane too, where it closes the pane as its close button does.
  // At a section root nothing is registered, so the press goes on to the app or the system.
  useDismissOnBack(api.canGoBack, api.back);
  const webKeys = Platform.OS === 'web' ? {onKeyDown} : undefined;

  const pushed = showDetail && lay.detail === 'push';
  // Derived while rendering, so the first frame of a push or pop already shows both screens in place.
  const place = {section: state.section, depth, route, push: lay.detail === 'push'};
  const [shown, setScene] = React.useState(() => firstScene(place));
  const scene = nextScene(shown, place);
  if (scene !== shown) setScene(scene);
  const contentRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const axis = useSharedAxis(scene, contentRef, (id) => setScene((s) => settle(s, id)));
  const title = pushed ? (route!.title ?? active.label) : (active.title ?? active.label);
  const actions = active.actions ?? [];
  const topBar = (
    <View ref={barRef}><TopAppBar
      variant="small"
      title={title}
      leading={pushed ? <IconButton icon={<Icon name="arrow_back" />} accessibilityLabel={backLabel} onPress={api.back} /> : undefined}
      /* Hidden under a pushed detail, like the section, and not unmounted: focus returns to the action that opened it. */
      trailing={<View style={pushed ? styles.hidden : styles.actions}>{actions.map((a) => (
        <IconButton key={a.icon} icon={<Icon name={a.icon} />} accessibilityLabel={a.label} onPress={a.onPress ? () => a.onPress!(api) : undefined} />
      ))}</View>}
    /></View>
  );

  const fab = active.fab && !route ? active.fab : undefined;
  const fabButton = fab ? (
    <Fab ref={(n) => { if (n) fabNode.current = n; }} variant="primary" icon={<Icon name={fab.icon} />} label={lay.nav === 'bar' ? undefined : fab.label} accessibilityLabel={fab.label} onPress={() => fab.onPress(api)} />
  ) : null;

  // One stable tree for every state: the section stays mounted (hidden while a detail is pushed), so its
  // scroll position and state survive opening and closing a detail. An open detail has one place too, pushed or in
  // the pane, so it keeps its state when the layout changes.
  const paneMode = showDetail && lay.detail === 'pane';
  const sectionLeaves = scene.leaving === 'section';
  const details: {id: number; route: Route; leaving: boolean}[] = [];
  if (scene.leaving && scene.leaving !== 'section') details.push({...scene.leaving, leaving: true});
  if (showDetail) details.push({id: scene.id, route: route!, leaving: false});
  const content = (
    <View ref={contentRef} style={[styles.row, scene.leaving ? styles.clip : null]}>
      <Layer leaving={sectionLeaves} target={sectionRef} style={[
        paneMode ? [styles.pane, {width: PANE_W, borderEndColor: colors.outlineVariant}] : styles.flex,
        sectionLeaves ? [styles.over, axis.leaving] : pushed ? styles.hidden : axis.entering,
      ]}>
        <Section />
      </Layer>
      {details.map((d) => {
        const Shown = screens[d.route.screen];
        return Shown ? (
          <Layer key={d.id} leaving={d.leaving} target={d.leaving || paneMode ? undefined : detailRef} label={paneMode ? undefined : d.route.title ?? active.label}
            style={d.leaving ? [styles.over, axis.leaving] : [styles.flex, axis.entering]}>
            {paneMode ? (
              <View style={[styles.paneHeader, {borderBottomColor: colors.outlineVariant}]}>
                <Text ref={detailRef as never} accessibilityRole="header" style={[typescale.titleMedium, styles.flex, {color: colors.onSurface}]}>{d.route.title ?? ''}</Text>
                <IconButton icon={<Icon name="close" />} accessibilityLabel={closeDetail} onPress={api.back} />
              </View>
            ) : null}
            {/* A leaving detail keeps seeing its own route, not the one it left for. */}
            <NavCtx.Provider value={d.leaving ? {...api, route: d.route, canGoBack: true} : api}>
              <LeavingContext.Provider value={d.leaving}>
                <LeavingGuard leaving={d.leaving}><Shown route={d.route} /></LeavingGuard>
              </LeavingContext.Provider>
            </NavCtx.Provider>
          </Layer>
        ) : null;
      })}
    </View>
  );

  return (
    <AppStateProvider initial={initialState}>
      <NavCtx.Provider value={api}>
        <View
          ref={rootRef}
          accessibilityLabel={name}
          onLayout={(e) => { const nw = Math.round(e.nativeEvent.layout.width); if (nw > 0 && nw !== measured) setMeasured(nw); }}
          {...webKeys}
          style={[styles.root, {backgroundColor: colors.surface}, webStyle(safeInsets), navKind ? null : webStyle(safeBottom)]}>
          <View style={styles.row}>
            {navKind === 'drawer' ? (
              <View style={[styles.drawer, {backgroundColor: colors.surfaceContainerLow}]}>
                <NavigationDrawer
                  headline={name}
                  activeKey={state.section}
                  onChange={api.select}
                  sections={[{items: sections.map((s) => ({key: s.id, label: s.label, icon: <Icon name={s.icon} />, badge: badgeNode(s.badge, s.label, badge)}))}]}
                />
                {fabButton ? <View style={styles.drawerFab}>{fabButton}</View> : null}
              </View>
            ) : null}
            {navKind === 'rail' ? (
              <WideNavigationRail accessibilityLabel={name} items={destinations} activeKey={state.section} onChange={api.select} header={fabButton ?? undefined} style={{alignSelf: 'stretch', width: 96}} />
            ) : null}
            <View style={[styles.flex, {backgroundColor: colors.surface}]}>
              {topBar}
              <View style={styles.flex}>
                {content}
                {(navKind === 'bar' || !navKind) && fabButton ? <View style={styles.fab}>{fabButton}</View> : null}
              </View>
            </View>
          </View>
          {navKind === 'bar' ? (
            <View style={webStyle(safeBottom)}>
              <NavigationBar accessibilityLabel={name} destinations={destinations} activeKey={state.section} onChange={api.select} />
            </View>
          ) : null}
        </View>
      </NavCtx.Provider>
    </AppStateProvider>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1, minWidth: 0, minHeight: 0},
  root: {flex: 1, minHeight: 0, overflow: 'hidden'},
  row: {flex: 1, flexDirection: 'row', minHeight: 0},
  pane: {borderEndWidth: 1},
  paneHeader: {flexDirection: 'row', alignItems: 'center', paddingStart: 16, paddingEnd: 4, minHeight: 56, borderBottomWidth: 1},
  drawer: {width: DRAWER_W},
  drawerFab: {paddingHorizontal: 28, paddingBottom: 16},
  fab: {position: 'absolute', end: 16, bottom: 16},
  hidden: {display: 'none'},
  actions: {flexDirection: 'row', alignItems: 'center', gap: 4},
  /* A leaving screen lies over the one that replaces it, at the same size. */
  over: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  /* Only while it moves: at rest a focus ring may reach past the content's edge. */
  clip: {overflow: 'hidden'},
});

// Notches and home indicators: CSS env() exists on the web only. On native, wrap the app in a SafeAreaView of your choice.
const safeInsets = {paddingStart: 'env(safe-area-inset-left)', paddingEnd: 'env(safe-area-inset-right)', paddingTop: 'env(safe-area-inset-top)'};
const safeBottom = {paddingBottom: 'env(safe-area-inset-bottom)'};

/**
 * Scrolling content area with the reading width and gutters; use as the root of a screen. Give `label` to a screen that
 * can hold nothing focusable: while it overflows, the area itself takes a tab stop with that name, or a keyboard
 * cannot scroll it.
 */
export function ScreenScroll({children, maxWidth = 960, label}: {children: React.ReactNode; maxWidth?: number; label?: string | undefined}) {
  /* Measured with or without a label: a screen may gain one while mounted, after its first layout. */
  const {onLayout, onContentSizeChange, ...stop} = useScrollableBody(label ?? '');
  return (
    <ScrollView onLayout={onLayout} onContentSizeChange={onContentSizeChange} {...(label ? stop : null)} style={styles.flex} contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth, alignSelf: 'center'}}>
      {children}
    </ScrollView>
  );
}
