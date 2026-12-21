import React from 'react';
import {View, Text, ScrollView, StyleSheet, Platform, useWindowDimensions, type ViewStyle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../../components/core/Icon';
import {Badge} from '../../components/core/Badge';
import {IconButton} from '../../components/buttons/IconButton';
import {Fab} from '../../components/buttons/Fab';
import {TopAppBar} from '../../components/navigation/TopAppBar';
import {NavigationBar} from '../../components/navigation/NavigationBar';
import {NavigationDrawer} from '../../components/navigation/NavigationDrawer';
import {WideNavigationRail} from '../../components/expressive/WideNavigationRail';
import {useDismissOnBack} from '../../components/useDismissOnBack';
import {layout, nav, keys, validate, type AppLayout, type KeyLike, type NavAction, type NavState, type Route} from './core';
import {activeNode, focusNode} from './focus';
import {AppStateProvider} from './useAppState';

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
  /** 2 to 5 sections with unique ids; anything else throws a clear error. Every section is a destination. */
  sections: AppSection[];
  /** Detail screens by `route.screen`, opened with `useAppNav().push({screen, params, title})`. Pushing an unregistered screen throws. */
  screens?: Record<string, DetailScreen>;
  /** Initial value of the shared store read by `useAppState`. */
  initialState?: object;
  /** First-paint width before the shell measures itself (story frames pass the device width). */
  width?: number;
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

const DRAWER_W = 280;
const PANE_W = 400;

function badgeNode(b: AppSection['badge'], label: string) {
  if (b === undefined || b === false) return undefined;
  return <Badge count={b === true ? undefined : b} label={b === true ? `New in ${label}` : `in ${label}`} />;
}

export function AppShell({name, sections, screens = {}, initialState = {}, width}: AppShellProps) {
  const problems = validate.validateShell(sections);
  if (problems.length) throw new Error(`AppShell "${name}": ${problems.join(' ')}`);
  const {colors, typescale} = useTheme();
  const win = useWindowDimensions();
  const [measured, setMeasured] = React.useState<number | undefined>(undefined);
  const w = measured ?? width ?? win.width;
  const lay = layout.appLayout(w);
  const [state, dispatch] = React.useReducer(
    (s: NavState, a: NavAction) => nav.navReducer(s, a),
    sections.map((s) => s.id),
    nav.initNav,
  );
  const route = nav.currentRoute(state);
  const active = sections.find((s) => s.id === state.section) ?? sections[0];
  const Section = active.screen;
  const Detail = route ? screens[route.screen] : undefined;
  const showDetail = !!route && !!Detail;

  // Latest state and screens for the stable callbacks below, and the elements that invoked each pushed route.
  const live = React.useRef({state, screens});
  live.current = {state, screens};
  const invokers = React.useRef(new Map<string, unknown>());
  const detailRef = React.useRef<unknown>(null);
  const depth = state.stacks[state.section].length;

  const api = React.useMemo<AppNav>(() => ({
    section: state.section, route, layout: lay, canGoBack: showDetail,
    select: (id) => dispatch({type: 'select', section: id}),
    push: (r) => {
      validate.assertRegistered(r, live.current.screens);
      const cur = live.current.state;
      invokers.current.set(`${cur.section}:${cur.stacks[cur.section].length}`, activeNode());
      dispatch({type: 'push', route: r});
    },
    replace: (r) => { validate.assertRegistered(r, live.current.screens); dispatch({type: 'replace', route: r}); },
    back: () => dispatch({type: 'back'}),
  }), [state, route, showDetail, lay.sizeClass]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus: on push move it to the detail; on back return it to the element that opened it. Section switches are not managed.
  const seen = React.useRef({section: state.section, depth});
  React.useEffect(() => {
    const p = seen.current;
    seen.current = {section: state.section, depth};
    if (p.section !== state.section) return;
    if (depth > p.depth) focusNode(detailRef.current);
    else if (depth < p.depth) {
      const key = `${state.section}:${depth}`;
      focusNode(invokers.current.get(key));
      invokers.current.delete(key);
    }
  }, [state.section, depth]);

  const destinations = sections.slice(0, 5).map((s) => ({key: s.id, label: s.label, icon: <Icon name={s.icon} />, badge: badgeNode(s.badge, s.label)}));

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
  const title = pushed ? (route!.title ?? active.label) : (active.title ?? active.label);
  const actions = pushed ? [] : (active.actions ?? []);
  const topBar = (
    <TopAppBar
      variant="small"
      title={title}
      leading={pushed ? <IconButton icon={<Icon name="arrow_back" />} accessibilityLabel="Back" onPress={api.back} /> : undefined}
      trailing={<>{actions.map((a) => (
        <IconButton key={a.icon} icon={<Icon name={a.icon} />} accessibilityLabel={a.label} onPress={a.onPress ? () => a.onPress!(api) : undefined} />
      ))}</>}
    />
  );

  const fab = active.fab && !route ? active.fab : undefined;
  const fabButton = fab ? (
    <Fab variant="primary" icon={<Icon name={fab.icon} />} label={lay.nav === 'bar' ? undefined : fab.label} accessibilityLabel={fab.label} onPress={() => fab.onPress(api)} />
  ) : null;

  // One stable tree for every state: the section stays mounted (hidden while a detail is pushed), so its
  // scroll position and state survive opening and closing a detail.
  const paneMode = showDetail && lay.detail === 'pane';
  const content = (
    <View style={styles.row}>
      <View style={[paneMode ? [styles.pane, {width: PANE_W, borderEndColor: colors.outlineVariant}] : styles.flex, pushed ? styles.hidden : null]}>
        <Section />
      </View>
      {showDetail && paneMode ? (
        <View style={styles.flex}>
          <View style={[styles.paneHeader, {borderBottomColor: colors.outlineVariant}]}>
            <Text ref={detailRef as never} accessibilityRole="header" style={[typescale.titleMedium, styles.flex, {color: colors.onSurface}]}>{route!.title ?? ''}</Text>
            <IconButton icon={<Icon name="close" />} accessibilityLabel="Close detail" onPress={api.back} />
          </View>
          <Detail route={route!} />
        </View>
      ) : null}
      {pushed ? (
        <View ref={detailRef as never} accessibilityLabel={title} role="region" style={styles.flex}>
          <Detail route={route!} />
        </View>
      ) : null}
    </View>
  );

  return (
    <AppStateProvider initial={initialState}>
      <NavCtx.Provider value={api}>
        <View
          accessibilityLabel={name}
          onLayout={(e) => { const nw = Math.round(e.nativeEvent.layout.width); if (nw > 0 && nw !== measured) setMeasured(nw); }}
          {...webKeys}
          style={[styles.root, {backgroundColor: colors.surface}, webStyle(safeInsets)]}>
          <View style={styles.row}>
            {lay.nav === 'drawer' ? (
              <View style={[styles.drawer, {backgroundColor: colors.surfaceContainerLow}]}>
                <NavigationDrawer
                  headline={name}
                  activeKey={state.section}
                  onChange={api.select}
                  sections={[{items: sections.map((s) => ({key: s.id, label: s.label, icon: <Icon name={s.icon} />, badge: badgeNode(s.badge, s.label)}))}]}
                />
                {fabButton ? <View style={styles.drawerFab}>{fabButton}</View> : null}
              </View>
            ) : null}
            {lay.nav === 'rail' ? (
              <WideNavigationRail items={destinations} activeKey={state.section} onChange={api.select} header={fabButton ?? undefined} style={{alignSelf: 'stretch', width: 96}} />
            ) : null}
            <View style={[styles.flex, {backgroundColor: colors.surface}]}>
              {topBar}
              <View style={styles.flex}>
                {content}
                {lay.nav === 'bar' && fabButton ? <View style={styles.fab}>{fabButton}</View> : null}
              </View>
            </View>
          </View>
          {lay.nav === 'bar' ? (
            <View style={webStyle(safeBottom)}>
              <NavigationBar destinations={destinations} activeKey={state.section} onChange={api.select} />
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
});

// Notches and home indicators: CSS env() exists on the web only. On native, wrap the app in a SafeAreaView of your choice.
const safeInsets = {paddingStart: 'env(safe-area-inset-left)', paddingEnd: 'env(safe-area-inset-right)', paddingTop: 'env(safe-area-inset-top)'};
const safeBottom = {paddingBottom: 'env(safe-area-inset-bottom)'};

/** Scrolling content area with the reading width and gutters; use as the root of a screen. */
export function ScreenScroll({children, maxWidth = 960}: {children: React.ReactNode; maxWidth?: number}) {
  return (
    <ScrollView style={styles.flex} contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth, alignSelf: 'center'}}>
      {children}
    </ScrollView>
  );
}
