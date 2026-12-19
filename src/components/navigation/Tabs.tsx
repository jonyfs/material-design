import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, I18nManager} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {elementDirection} from '../../rtl';
import {tabDomId, tabPanelAttrs, indicatorStyle, inferRtl, tabArrowStep, tabStopIndex} from './tabsLayout';

/**
 * Primary or secondary tab bar.
 *
 * The active indicator is the piece with no CSS equivalent to lean on. The web build animated a
 * `::after` underline with a transform; here the indicator is a View whose left/width are measured
 * from the tab layouts via onLayout, because RN cannot read a sibling's box in CSS. Primary tabs
 * carry a short pill indicator under the label; secondary tabs carry a full-width underline — the
 * two are genuinely different shapes, not a colour swap.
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
  const lay = active === undefined ? undefined : layouts[active];
  const [barWidth, setBarWidth] = React.useState(0);
  const rtl = inferRtl(tabs.map((t) => layouts[t.key]?.x), I18nManager.isRTL);
  const nodes = React.useRef<Record<string, any>>({});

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
            {t.icon}
            <Text style={[typescale.titleSmall, {flexShrink: scrollable ? 0 : 1, textAlign: 'center', color: on ? colors.primary : colors.onSurfaceVariant}]}>{t.label}</Text>
            </>)}
          </Pressable>
        );
      })}
      {lay && (barWidth > 0 || !rtl) ? (
        <View
          /* The whole indicator style comes from the pure builder: a logical `start`, never a physical offset (native swaps it under RTL while onLayout x stays physical). */
          style={indicatorStyle({x: lay.x, width: lay.width, barWidth, variant, rtl, color: colors.primary})}
        />
      ) : null}
    </View>
  );

  return scrollable
    ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={style}>{bar}</ScrollView>
    : <View style={style}>{bar}</View>;
}
