import React from 'react';
import {View, Text, Pressable, I18nManager, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';
import {Icon} from '../core/Icon.tsx';
import {IconButton} from '../buttons/IconButton.tsx';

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
  compact?: boolean;
  style?: object;
}

/** 1-based page window with 'gap' markers. Exported for tables that render their own page controls. */
export function pageWindow(page: number, count: number, siblings = 1): (number | 'gap')[] {
  /* Constant length by construction: 2·siblings + 5 slots in every position. The first version kept
     first/last/current/siblings and collapsed whatever was left, which measured 4, 5, 6 or 7 slots
     depending on the page — so the buttons moved under the pointer, the exact thing the comment above
     promised they would not do. Near an edge, the window now EXTENDS into the slot a gap would have used. */
  const span = siblings * 2 + 5;
  if (count <= span) return Array.from({length: count}, (_, i) => i + 1);
  const run = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
  if (page <= siblings + 3) return [...run(1, siblings * 2 + 3), 'gap', count];
  if (page >= count - siblings - 2) return [1, 'gap', ...run(count - siblings * 2 - 2, count)];
  return [1, 'gap', ...run(page - siblings, page + siblings), 'gap', count];
}

export function Pagination({page, pageCount, onChange, siblings = 1, compact = false, style}: PaginationProps) {
  const {colors, typescale} = useTheme();
  const rtl = I18nManager.isRTL;
  const prevIcon = rtl ? 'chevron_right' : 'chevron_left';
  const nextIcon = rtl ? 'chevron_left' : 'chevron_right';
  const go = (p) => { if (p >= 1 && p <= pageCount && p !== page) onChange?.(p); };

  const prev = <IconButton variant="standard" icon={<Icon name={prevIcon} />} accessibilityLabel="Previous page" disabled={page <= 1} onPress={() => go(page - 1)} />;
  const next = <IconButton variant="standard" icon={<Icon name={nextIcon} />} accessibilityLabel="Next page" disabled={page >= pageCount} onPress={() => go(page + 1)} />;

  if (compact) {
    return (
      <View accessibilityRole="navigation" accessibilityLabel="Pagination" style={[styles.row, style]}>
        {prev}
        <Text style={[typescale.bodyMedium, styles.count, {color: colors.onSurface}]}>Page {page} of {pageCount}</Text>
        {next}
      </View>
    );
  }
  return (
    <View accessibilityRole="navigation" accessibilityLabel="Pagination" style={[styles.row, style]}>
      {prev}
      {pageWindow(page, pageCount, siblings).map((p, i) => p === 'gap' ? (
        <Text key={'g' + i} accessibilityElementsHidden aria-hidden style={[typescale.bodyMedium, styles.gap, {color: colors.onSurfaceVariant}]}>…</Text>
      ) : (
        <Pressable
          key={p}
          onPress={() => go(p)}
          accessibilityRole="button"
          accessibilityLabel={'Page ' + p}
          aria-current={p === page ? 'page' : undefined}
          accessibilityState={{selected: p === page}}
          style={[styles.num, p === page ? {backgroundColor: colors.secondaryContainer} : null]}>
          <Text style={[typescale.labelLarge, {color: p === page ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{p}</Text>
        </Pressable>
      ))}
      {next}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 2, flexWrap: 'nowrap'},
  num: {minWidth: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8},
  gap: {width: 32, textAlign: 'center'},
  count: {paddingHorizontal: 12},
});
