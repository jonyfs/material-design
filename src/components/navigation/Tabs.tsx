import React from 'react';
import {Animated, View, Text, Pressable, ScrollView, StyleSheet, I18nManager, Platform, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {tintIcon} from '../tintIcon';
import {useMotionValue} from '../useMotionValue';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {elementDirection} from '../../rtl';
import {tabDomId, tabPanelAttrs, indicatorStyle, indicatorTravel, inferRtl, revealOffset, tabArrowStep, tabStopIndex, stripGrow} from './tabsLayout';

/**
 * Primary or secondary tab bar.
 *
 * The active indicator is the piece with no CSS equivalent to lean on. The web build animated a
 * `::after` underline with a transform; here the indicator is a View whose left/width are measured
 * from the tab layouts via onLayout, because RN cannot read a sibling's box in CSS. Primary tabs
 * carry a short pill indicator under the label; secondary tabs carry a full-width underline — the
 * two are genuinely different shapes, not a colour swap. The indicator slides to a new tab
 * (`standardFastSpatial`), or is there at once under reduced motion.
 *
 * A `scrollable` strip brings the selected tab into view when the selection changes, and at the start.
 * An icon takes its label's colour and 24dp, unless the node sets its own.
 *
 * The bar is a `tablist`, and that is not decoration. Each tab already announced as "tab", but with no
 * tablist around them there is no set for a screen reader to count: no "2 of 5", no way to tell a tab
 * strip from five loose tabs on the page. Arrow keys move between them because a tablist that only
 * answers Tab makes the user step through every tab to reach the content — ArrowLeft/Right, Home and
 * End are what WAI-ARIA specifies, and selection follows focus (automatic activation), which is right
 * here because switching tabs is cheap.
 */
export interface TabItem { key: string; label: string; icon?: React.ReactNode; }
export interface TabsProps {
  variant?: 'primary' | 'secondary';
  tabs?: TabItem[];
  activeKey?: string;
  scrollable?: boolean;
  /** Web: when set, each tab gets an `id` and the selected one `aria-controls` (only the selected panel is normally mounted, and `aria-controls` must name an element that exists) so a panel built with `tabPanelProps(idPrefix, key)` is linked to its tab. */
  idPrefix?: string;
  onChange?: (key: string) => void;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', position: 'relative'},
  tab: {flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, gap: 4, flexDirection: 'row'},
});

/** How much of the neighbouring tab shows when the strip scrolls to one. */
const PEEK = 48;

/** The indicator, mounted once the tabs are measured so it starts at its place instead of sliding in. */
function Indicator({index, travel, style}: {index: number; travel: NonNullable<ReturnType<typeof indicatorTravel>>; style: object}) {
  const {motion} = useTheme();
  /* The spring runs on the tab index and the ranges turn it into distances, so a resize or a font load moves the indicator at once.
     On the JS driver: `style` and the ranges change in the same commit, and the native driver would apply them a frame apart. */
  const at = useMotionValue(index, {spring: motion.spring.standardFastSpatial, kind: 'spatial'});
  const {inputRange} = travel;
  return (
    <Animated.View
      pointerEvents="none"
      style={[style, {transform: [
        {translateX: at.interpolate({inputRange, outputRange: travel.translateX})},
        {scaleX: at.interpolate({inputRange, outputRange: travel.scaleX})},
      ]}]}
    />
  );
}

/** Props for the content a tab controls: spread on the panel `View`. Web only; on device they are ignored. */
export function tabPanelProps(idPrefix: string, key: string): object {
  return webProps(tabPanelAttrs(idPrefix, key));
}

export function Tabs({variant = 'primary', tabs = [], activeKey, scrollable = false, idPrefix, onChange, style}: TabsProps) {
  const {colors, typescale} = useTheme();
  const [layouts, setLayouts] = React.useState<Record<string, {x: number; width: number}>>({});
  const active = activeKey ?? tabs[0]?.key;
  /* The tab stop: the selected tab, or the first one when activeKey matches none. The arrows step from the focused tab (see onKeyDown). */
  const idx = tabStopIndex(tabs.map((t) => t.key), active);
  /* No indicator when activeKey matches no tab, also when that tab was here and its measurement still is. */
  const lay = active !== undefined && tabs[idx]?.key === active ? layouts[active] : undefined;
  const [barWidth, setBarWidth] = React.useState(0);
  const rtl = inferRtl(tabs.map((t) => layouts[t.key]?.x), I18nManager.isRTL);
  const nodes = React.useRef<Record<string, any>>({});
  const travel = lay ? indicatorTravel(tabs.map((t) => layouts[t.key]), idx, variant) : undefined;

  /* On the web `onLayout` runs when a view changes size, not when it only moves: a longer label or a removed tab shifts
     the others without a word. So when anything about the strip changes, read the measured tabs again. */
  React.useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    setLayouts((m) => {
      let next = m;
      for (const {key} of tabs) {
        const node = nodes.current[key], old = m[key];
        if (!old || typeof node?.offsetLeft !== 'number') continue;
        const x = node.offsetLeft, width = node.offsetWidth;
        if (x !== old.x || width !== old.width) next = {...next, [key]: {x, width}};
      }
      return next;
    });
  }, [tabs, layouts, barWidth]);

  const reduced = useReducedMotion();
  const scroller = React.useRef<any>(null);
  const scrolledTo = React.useRef<number | undefined>(undefined);
  const [viewport, setViewport] = React.useState(0);
  const revealed = React.useRef<string | undefined>(undefined);
  /* Once per selection, when everything is measured: a later measurement must not pull the strip back from where the
     user scrolled it. The first time it jumps; after that it scrolls, or jumps under reduced motion. */
  React.useEffect(() => {
    if (!scrollable || !lay || active === undefined || !viewport || !barWidth || revealed.current === active) return;
    const initial = revealed.current === undefined;
    revealed.current = active;
    const max = Math.max(0, barWidth - viewport);
    /* On the web read the live position (focus may have scrolled the strip in this very event). There `scrollLeft` runs
       from -max to 0 right to left; `base` turns it into the distance from the left edge that `onLayout` uses. */
    const node = scroller.current?.getScrollableNode?.();
    const live: number | undefined = typeof node?.scrollLeft === 'number' ? node.scrollLeft : undefined;
    const base = live !== undefined && elementDirection(node) === 'rtl' ? max : 0;
    const offset = live !== undefined ? live + base : scrolledTo.current ?? (rtl ? max : 0);
    const to = revealOffset({x: lay.x, width: lay.width, offset, viewport, content: barWidth, peek: PEEK});
    if (to !== undefined) scroller.current?.scrollTo({x: to - base, animated: !initial && !reduced});
  }, [scrollable, active, lay, viewport, barWidth, rtl, reduced]);

  /* Web-only: RN has no key events on a View, and the platform's own tab gestures cover the same
     ground there. Focus moves with selection so the ring never sits on a tab that is not the current
     one. */
  const onKeyDown = (e: any) => {
    const domDirection = elementDirection(e.currentTarget);
    const step = tabArrowStep(e.key, {domDirection, xs: tabs.map((t) => layouts[t.key]?.x), flag: I18nManager.isRTL});
    /* Step from the tab that has focus: a parent that does not follow onChange leaves the selected tab (idx) behind,
       and stepping from it would pin the arrows to one neighbour. idx when the target is not one of the tabs. */
    const target0 = e.target;
    const focusedAt = tabs.findIndex((t) => {
      const n = nodes.current[t.key];
      return !!n && (n === target0 || (typeof n.contains === 'function' && n.contains(target0)));
    });
    const from = focusedAt >= 0 ? focusedAt : idx;
    let next = -1;
    if (step) next = (from + step + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    const target = next < 0 ? undefined : tabs[next];
    if (!target) return;
    e.preventDefault();
    onChange?.(target.key);
    nodes.current[target.key]?.focus?.();
  };

  const bar = (
    <View
      accessibilityRole="tablist"
      onLayout={(e: any) => setBarWidth(e.nativeEvent.layout.width)}
      {...({onKeyDown} as object)}
      style={[styles.bar, {borderBottomWidth: 1, borderBottomColor: colors.outlineVariant, backgroundColor: colors.surface}]}>
      {tabs.map((t, i) => {
        const on = t.key === active;
        return (
          <Pressable
            key={t.key}
            ref={(n: any) => { nodes.current[t.key] = n; }}
            onPress={() => onChange?.(t.key)}
            onLayout={(e: any) => {
              const {x, width} = e.nativeEvent.layout;
              setLayouts((m) => ({...m, [t.key]: {x, width}}));
            }}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            {...webProps({...webAria({selected: on}), ...(idPrefix ? {id: tabDomId(idPrefix, 'tab', t.key), ...(on ? {'aria-controls': tabDomId(idPrefix, 'panel', t.key)} : {})} : {})})}
            /* One tab stop for the tablist: the selected tab (the first when activeKey matches none). Arrows move between tabs. */
            tabIndex={i === idx ? 0 : -1}
            style={[styles.tab, scrollable ? {flex: 0, minWidth: 90} : null]}>
            {({pressed, hovered, focused}: PressState) => (<>
            <StateLayer color={on ? colors.primary : colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />
            {tintIcon(t.icon, on ? colors.primary : colors.onSurfaceVariant)}
            <Text style={[typescale.titleSmall, {flexShrink: scrollable ? 0 : 1, textAlign: 'center', color: on ? colors.primary : colors.onSurfaceVariant}]}>{t.label}</Text>
            </>)}
          </Pressable>
        );
      })}
      {lay && travel && (barWidth > 0 || !rtl) ? (
        <Indicator
          /* Other tabs are another strip: an index that now means another tab must not slide. */
          key={JSON.stringify(tabs.map((t) => t.key))}
          index={idx}
          travel={travel}
          /* The whole indicator style comes from the pure builder: a logical `start`, never a physical offset (native swaps it under RTL while onLayout x stays physical). */
          style={indicatorStyle({x: lay.x, width: lay.width, barWidth, variant, rtl, color: colors.primary})}
        />
      ) : null}
    </View>
  );

  const hug = stripGrow(StyleSheet.flatten(style) as {flex?: number; flexGrow?: number} | undefined);

  return scrollable
    ? (
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(e: any) => setViewport(e.nativeEvent.layout.width)}
        onScroll={(e: any) => { scrolledTo.current = e.nativeEvent.contentOffset.x; }}
        style={[hug, style]}>
        {bar}
      </ScrollView>
    )
    : <View style={style}>{bar}</View>;
}
