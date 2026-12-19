import React from 'react';
import {View, Text, Pressable, I18nManager, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {pageWindow, numberedRowFits} from './paginationWindow.js';
import {useAnnounce} from './useAnnounce';

export {pageWindow, numberedRowWidth, numberedRowFits} from './paginationWindow.js';

/**
 * Moving through a result set too long for one screen.
 *
 * Prefer infinite scroll or a "Load more" button for feeds; pagination is for sets where position MEANS
 * something — search results someone will return to, a table they will cite by page, an admin list.
 *
 * The page window always keeps first and last, the current page and `siblings` either side, and collapses
 * the gaps into "…". It never collapses a gap of one page, because "1 … 3" hides a single page behind an
 * ellipsis that takes the same room the "2" would. So the control has a constant width as the user moves
 * — buttons do not jump under the pointer.
 *
 * `compact` drops the numbers for "Page 3 of 12" plus arrows: right for a phone, where seven 48dp targets
 * do not fit, and for tables where the count matters more than random access.
 *
 * Chevrons are direction-aware. "Previous" points toward the start of the reading direction, so it is
 * `chevron_right` in RTL — mirroring only the layout and not the glyph leaves arrows pointing away from the
 * pages they lead to.
 */
export interface PaginationProps {
  page: number;
  pageCount: number;
  onChange?: (page: number) => void;
  siblings?: number;
  /** Always show "Page 3 of 12" plus arrows. Without it the control still falls back to this form
   *  by itself when the numbered row does not fit the width it was given. */
  compact?: boolean;
  /** The words the control says. An app passes its own translations. */
  labels?: Partial<PaginationLabels>;
  style?: object;
}

export interface PaginationLabels {
  navigation: string;
  previous: string;
  next: string;
  /** Visible text and name of a numbered button. */
  page: (page: number) => string;
  /** The compact summary. A function because word order is the language's. */
  summary: (page: number, pageCount: number) => string;
}

const DEFAULT_LABELS: PaginationLabels = {
  navigation: 'Pagination',
  previous: 'Previous page',
  next: 'Next page',
  page: (p) => 'Page ' + p,
  summary: (p, n) => 'Page ' + p + ' of ' + n,
};

export function Pagination({page, pageCount, onChange, siblings = 1, compact = false, labels, style}: PaginationProps) {
  const {colors, typescale} = useTheme();
  const L = {...DEFAULT_LABELS, ...labels};
  const [avail, setAvail] = React.useState<number | undefined>(undefined);
  const rtl = I18nManager.isRTL;
  const prevIcon = rtl ? 'chevron_right' : 'chevron_left';
  const nextIcon = rtl ? 'chevron_left' : 'chevron_right';
  const go = (p: number) => { if (p >= 1 && p <= pageCount && p !== page) onChange?.(p); };

  const prev = <View style={styles.arrow}><IconButton variant="standard" style={styles.arrowButton} icon={<Icon name={prevIcon} />} accessibilityLabel={L.previous} disabled={page <= 1} onPress={() => go(page - 1)} /></View>;
  const next = <View style={styles.arrow}><IconButton variant="standard" style={styles.arrowButton} icon={<Icon name={nextIcon} />} accessibilityLabel={L.next} disabled={page >= pageCount} onPress={() => go(page + 1)} /></View>;

  /* Seven 48dp targets are 430dp wide: wider than a 360dp phone. Rather than let the row overflow
     the screen, fall back to the summary form when the measured width cannot hold it. */
  const inline = !compact && numberedRowFits(avail, page, pageCount, siblings);
  const measure = (e: {nativeEvent: {layout: {width: number}}}) => setAvail(e.nativeEvent.layout.width);
  const summary = L.summary(page, pageCount);
  useAnnounce(summary);
  /* One polite live region in both forms, at the same place in the tree, so it stays mounted when the row flips between
     them (a region mounted together with its text is often not announced). In the summary form it is the visible
     count; in the numbered form it is visually hidden, because the buttons already show the page but say nothing on
     Next. iOS has no live regions: useAnnounce speaks the same text there. */
  const region = (
    <Text key="summary" accessibilityLiveRegion="polite"
      style={inline ? styles.srOnly : [typescale.bodyMedium, styles.count, {color: colors.onSurface}]}>{summary}</Text>
  );
  return (
    <View accessibilityRole="navigation" accessibilityLabel={L.navigation} onLayout={measure} style={[styles.row, style]}>
      {prev}
      {region}
      {inline ? pageWindow(page, pageCount, siblings).map((p, i) => p === 'gap' ? (
        <Text key={'g' + i} accessibilityElementsHidden aria-hidden style={[typescale.bodyMedium, styles.gap, {color: colors.onSurfaceVariant}]}>…</Text>
      ) : (
        <Pressable
          key={p}
          onPress={() => go(p)}
          accessibilityRole="button"
          accessibilityLabel={L.page(p)}
          aria-current={p === page ? 'page' : undefined}
          accessibilityState={{selected: p === page}}
          style={styles.num}>
          {({pressed, hovered, focused}: PressState) => (<>
          <View style={[styles.dot, p === page ? {backgroundColor: colors.secondaryContainer} : null]}>
            <StateLayer color={p === page ? colors.onSecondaryContainer : colors.onSurface} radius={20} pressed={pressed} hovered={hovered} focused={focused} />
            <Text style={[typescale.labelLarge, {color: p === page ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{p}</Text>
          </View>
          </>)}
        </Pressable>
      )) : null}
      {next}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', maxWidth: '100%', alignSelf: 'stretch'},
  /* 48dp target around a 40dp circle: hitSlop is ignored on the web, so the target is real layout. */
  num: {minWidth: 48, height: 48, alignItems: 'center', justifyContent: 'center'},
  /* The pressable itself is 48dp: IconButton's hitSlop is ignored on the web, so a 40dp button was a 40dp target. */
  arrowButton: {width: 48, height: 48},
  /* IconButton is 40dp by default; the wrapper keeps the arrow's slot 48dp so the row's width maths holds. */
  arrow: {width: 48, height: 48, alignItems: 'center', justifyContent: 'center'},
  dot: {minWidth: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8},
  gap: {width: 24, textAlign: 'center'},
  count: {paddingHorizontal: 12, flexShrink: 1, textAlign: 'center'},
  /* Out of the row's flow and invisible, still read: the row's width maths does not see it. */
  srOnly: {position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden'},
});
