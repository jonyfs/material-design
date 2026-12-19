import React from 'react';
import {View, Text, Pressable, I18nManager, StyleSheet, Platform, AccessibilityInfo, findNodeHandle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {Icon} from '../core/Icon';
import {moveFocus} from './screenReader.js';

/**
 * Where the current page sits in a hierarchy, with a way back up each level.
 *
 * Breadcrumbs are for DEEP, stable hierarchies — a file tree, a product category, an admin area. In a
 * flow (checkout, onboarding) use `Stepper`; in a two-level app, the top app bar's back arrow already
 * says everything a breadcrumb would. On compact windows prefer that back arrow: a trail that wraps to
 * two lines on a phone costs more room than it saves.
 *
 * By default the last item is the current page: not a link, and marked `aria-current="page"`. Linking
 * to the page you are on is a dead control. When the page already names itself in its title, pass
 * `lastIsCurrent={false}` and give only the ancestors: then no crumb is "where you are", and the last
 * one is drawn like any other ancestor — painting it as the current page would put that convention on
 * a parent.
 *
 * A crumb with `onPress` is a link in `primary`. A crumb without one is plain text in
 * `onSurfaceVariant`, wherever it sits: an ancestor with nowhere to go (a grouping with no page of its
 * own) is support text, and drawing it as a link would make it a dead control.
 *
 * Past `maxItems` the middle collapses into a "…" button that expands the trail in place — first and the
 * last two always stay, because the root orients and the parent is the most likely destination.
 *
 * The separator is a chevron that flips under RTL. A mirrored row with an un-mirrored glyph reads as each
 * crumb pointing away from the next one.
 *
 * Structure: a `navigation` landmark around a `list` of `listitem`s. The list is not decoration — a
 * listitem whose parent is not a list is invalid ARIA, and screen readers then drop the "n of m" count.
 * The roles are written as `role`, because React Native's `accessibilityRole` union has neither
 * `navigation` nor `listitem`, and `role` is what both RN (0.71+) and react-native-web read.
 */
export interface Crumb { label: string; onPress?: () => void; }

/** The words the trail says that are not crumbs. An app passes its own translations. */
export interface BreadcrumbsLabels {
  /** Name of the navigation landmark. */
  navigation: string;
  /** Name of the "…" button. A function, because the count sits inside the sentence and its grammar
   *  (plural, word order) is the language's, not ours. */
  showMore: (hidden: number) => string;
}

export interface BreadcrumbsProps {
  items: Crumb[];
  maxItems?: number;
  /** The last item is the current page (default). `false`: every item is an ancestor, none is marked
   *  current, and the page names itself elsewhere — in its title. */
  lastIsCurrent?: boolean;
  labels?: Partial<BreadcrumbsLabels>;
  style?: object;
}

const DEFAULT_LABELS: BreadcrumbsLabels = {
  navigation: 'Breadcrumb',
  showMore: (n) => 'Show ' + n + ' more levels',
};

export function Breadcrumbs({items = [], maxItems = 4, lastIsCurrent = true, labels, style}: BreadcrumbsProps) {
  const {colors, typescale} = useTheme();
  const L = {...DEFAULT_LABELS, ...labels};
  const [expanded, setExpanded] = React.useState(false);
  const rtl = I18nManager.isRTL;
  const sep = rtl ? 'chevron_left' : 'chevron_right';

  const collapse = !expanded && items.length > maxItems;
  const first = items[0];
  const shown: (Crumb | 'more')[] = collapse && first ? [first, 'more', ...items.slice(-2)] : items;
  /* Links by their index in `items`. Pressing "…" unmounts it, and focus would fall to the page body; so once the trail
     has expanded, focus goes to the first revealed crumb that is a link, else the next link to its right. When no
     crumb after the root is a link there is nothing focusable to land on and focus is left where the browser puts it.
     On device `focus()` does not move the screen reader's cursor, so moveFocus sets accessibility focus there instead. */
  const links = React.useRef<Record<number, {focus?: () => void} | null>>({});
  React.useEffect(() => {
    if (!expanded) return;
    for (let i = 1; i < items.length; i++) {
      const node = links.current[i];
      if (items[i]?.onPress && node) { moveFocus(Platform.OS, node, {findNodeHandle, setAccessibilityFocus: (tag) => AccessibilityInfo.setAccessibilityFocus(tag)}); return; }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  return (
    <View role="navigation" aria-label={L.navigation} style={style}>
      <View role="list" style={styles.row}>
        {shown.map((c, i) => {
          const current = lastIsCurrent && i === shown.length - 1;
          const at = collapse && i > 1 ? items.length - (shown.length - i) : i;
          return (
            <View key={c === 'more' ? 'more' : c.label + i} style={styles.cell} role="listitem">
              {i > 0 ? <Icon name={sep} size={18} color={colors.onSurfaceVariant} /> : null}
              {c === 'more' ? (
                <Pressable
                  onPress={() => setExpanded(true)}
                  accessibilityRole="button"
                  accessibilityLabel={L.showMore(items.length - 3)}
                  style={styles.link}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={colors.onSurface} radius={4} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>…</Text>
                  </>)}
                </Pressable>
              ) : current ? (
                <Text aria-current="page" style={[typescale.bodyMedium, {color: colors.onSurface, fontWeight: '500'}]}>{c.label}</Text>
              ) : c.onPress ? (
                <Pressable ref={(n: {focus?: () => void} | null) => { links.current[at] = n; }} onPress={c.onPress} accessibilityRole="link" style={styles.link}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={colors.primary} radius={4} pressed={pressed} hovered={hovered} focused={focused} />
                  <Text style={[typescale.bodyMedium, {color: colors.primary}]}>{c.label}</Text>
                  </>)}
                </Pressable>
              ) : (
                <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{c.label}</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* The link and the "…" are 48×48 at least, in layout. `hitSlop` was the old way to reach the touch
   target, and react-native-web ignores it: on the web the target was the 20px text line. A min size
   costs row height, which is the target's whole point; the padding stays for the focus ring. */
const styles = StyleSheet.create({
  row: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 4},
  cell: {flexDirection: 'row', alignItems: 'center', gap: 4, marginEnd: 4, maxWidth: '100%', flexShrink: 1, minWidth: 0},
  link: {minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, paddingHorizontal: 2, borderRadius: 4},
});
