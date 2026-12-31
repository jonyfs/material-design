import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {blend, readableOn} from './chartText.js';
import {webStyle, webProps} from '../../webStyle';
import {StateLayer} from '../StateLayer';
import {useScrollableBody} from '../useScrollableBody';
import type {PressState} from '../pressState';

/**
 * Grade — a data grid with charts inside its cells.
 *
 * The chart type nobody calls a chart and everybody uses most. It belongs in this family rather than in
 * `collections/` because its cells encode numbers visually: a bar, a sparkline, a heat tint. A `List` is
 * for reading records one at a time; this is for comparing a column at a glance, which is the same job as
 * a bar chart with the exact values still legible beside it.
 *
 * FOUR DECISIONS.
 *
 * Numeric columns right-align and use TABULAR figures. Proportional digits make columns of numbers ragged
 * at the decimal point, which defeats the one advantage a table has over a chart — that you can read the
 * values exactly. `font-variant-numeric` is the whole fix and it is almost always missing.
 *
 * The header is a `columnheader` row with `aria-sort`, so a screen reader announces which column orders
 * the table and in which direction. A grid whose sort state is only a caret glyph tells a sighted mouse
 * user everything and everyone else nothing.
 *
 * `bar` and `heat` cells scale against the column's OWN extent, not a global one. A revenue column and a
 * percentage column share no scale, and normalising them together would make one of them flat.
 *
 * Sorting is controlled — the grid never mutates the caller's rows. A component that sorts internally
 * quietly disagrees with the data the caller thinks it is showing, which becomes a bug the moment the
 * caller paginates or exports.
 */
/* Every numeric cell goes through ONE formatter. The cells used to print `{num}{c.unit}`, which made a unit
   a suffix by construction and never grouped digits — "62000R$" in a currency column. Correct for "%",
   wrong for money: the symbol position, the grouping separator and the decimal separator are all locale
   facts (R$ 62.000 in pt-BR, $62,000 in en-US, 62 000 € in fr-FR), and Intl.NumberFormat already knows them. */
/* `Intl.NumberFormat` is expensive to construct and a grid prints one per cell, on every render. The formats are few
   (a locale and a handful of option sets), so each is built once and reused. */
const formatters = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: string | undefined, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale ?? ''}|${options.style ?? ''}|${options.currency ?? ''}|${options.minimumFractionDigits ?? ''}|${options.maximumFractionDigits ?? ''}`;
  let f = formatters.get(key);
  if (!f) { f = new Intl.NumberFormat(locale, options); formatters.set(key, f); }
  return f;
}
export function formatCell(v: number, c: {unit?: string; currency?: string; decimals?: number}, locale?: string) {
  const d = c.decimals;
  if (c.currency) {
    return numberFormat(locale, {style: 'currency', currency: c.currency,
      minimumFractionDigits: d ?? 0, maximumFractionDigits: d ?? 0}).format(v);
  }
  const n = numberFormat(locale, d == null ? {maximumFractionDigits: 2} : {minimumFractionDigits: d, maximumFractionDigits: d}).format(v);
  return c.unit ? n + c.unit : n;
}

export interface GradeColumn {
  key: string;
  label?: string;
  /** `text` left-aligns; `number` right-aligns with tabular figures; `bar`/`heat`/`spark` encode visually. */
  render?: 'text' | 'number' | 'bar' | 'heat';
  width?: number;
  /** Appended after the number — for "%", "ms", "kg". Use `currency` for money, which also groups and places
   *  the symbol where the locale puts it. */
  unit?: string;
  /** ISO 4217 code ("BRL", "USD", "EUR"). Formats the cell as money in `locale`. */
  currency?: string;
  /** Fixed decimals. Defaults to 0 for currency and to whatever the value carries otherwise. */
  decimals?: number;
  align?: 'left' | 'right';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
}

export interface GradeProps {
  /** BCP 47 tag for number and currency formatting. Defaults to the device locale. */
  locale?: string;
  columns?: GradeColumn[];
  rows?: Record<string, unknown>[];
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string, dir: 'asc' | 'desc') => void;
  onRowPress?: (row: Record<string, unknown>, index: number) => void;
  height?: number;
  zebra?: boolean;
  title?: string;
  /** Shown in place of the rows when there are none. */
  emptyText?: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch'},
  head: {flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, paddingBottom: 8, marginBottom: 2},
  row: {flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 4},
  cell: {paddingHorizontal: 8},
});

/** Narrowest a column may get before the grid scrolls sideways: numbers and bars must never be cut with an
 *  ellipsis ("$125…" reads as a different number), so they get room for a grouped figure; text can truncate. */
const colMin = (c: GradeColumn) => c.width || (c.render === 'bar' ? 120 : c.render === 'number' || c.render === 'heat' ? 84 : 112);

export function Grade({
  locale, columns = [], rows = [], sortKey, sortDir = 'desc', onSort, onRowPress,
  height, zebra = true, title, emptyText = 'No rows to show', style,
}: GradeProps) {
  const {colors, typescale} = useTheme();

  // Per-column extents, so a bar or heat cell is relative to its own column.
  const extents = React.useMemo(() => {
    const out: Record<string, [number, number]> = {};
    for (const c of columns) {
      if (c.render !== 'bar' && c.render !== 'heat') continue;
      const nums = rows.map(r => Number(r[c.key]) || 0);
      out[c.key] = [Math.min(0, ...nums), Math.max(1, ...nums)];
    }
    return out;
  }, [columns, rows]);

  const press = (c: GradeColumn) => {
    if (!onSort) return;
    onSort(c.key, sortKey === c.key && sortDir === 'desc' ? 'asc' : 'desc');
  };

  const cellText = (r: Record<string, unknown>, c: (typeof columns)[number]) => {
    const raw = r[c.key];
    const numeric = c.render === 'number' || c.render === 'bar' || c.render === 'heat';
    return numeric && raw !== '' && raw != null && !isNaN(Number(raw)) ? formatCell(Number(raw), c, locale) : String(raw ?? '');
  };
  const spokenRow = (r: Record<string, unknown>) => columns.map(c => `${c.label || c.key}: ${cellText(r, c)}`).join(', ');

  /* A grid of rows nobody can press has nothing to tab to, so a body taller than `height` could not be scrolled from
     the keyboard. While it overflows, the scroller takes focus and is the rowgroup itself: a group between the
     table and its rows would break the table. */
  const scrollProps = useScrollableBody(title || 'Data table');
  const scrolls = !!height && scrollProps.tabIndex === 0;
  /* The same sideways: with no sortable header there may be nothing to tab to. */
  const sidewaysProps = useScrollableBody(title || 'Data table', true);
  const body = (
    <View {...(scrolls ? null : {accessibilityRole: 'rowgroup' as const})}>
      {rows.length === 0 ? (
        /* Inside a row and a cell: a rowgroup may only own rows, so a bare Text there is invalid ARIA. */
        <View accessibilityRole="row">
          <Text accessibilityRole="cell" style={[typescale.bodyMedium, {color: colors.onSurfaceVariant, paddingVertical: 24, textAlign: 'center'}]}>{emptyText}</Text>
        </View>
      ) : null}
      {rows.map((r, ri) => {
        const inner = (
          /* `row` on every body row and `cell` on every value — the header was the only part exposed, so a
             screen reader got four sorted column names and then one undifferentiated string per row
             ("Busca4820038%4.2%"). Announcing which column orders rows whose cells are invisible to the
             reader is worse than not announcing it: it promises structure that is not there. */
          columns.map(c => {
              const raw = r[c.key];
              const num = Number(raw) || 0;
              const numeric = c.render === 'number' || c.render === 'bar' || c.render === 'heat';
              const align = c.align || (numeric ? 'right' : 'left');
              const cellStyle = [styles.cell, {width: c.width, flex: c.width ? undefined : 1, minWidth: colMin(c)}];

              if (c.render === 'bar') {
                const [lo, hi] = extents[c.key] || [0, 1];
                const frac = Math.max(0, Math.min(1, (num - lo) / ((hi - lo) || 1)));
                return (
                  <View key={c.key} accessibilityRole="cell" style={[...cellStyle, {flexDirection: 'row', alignItems: 'center', gap: 8}]}>
                    <View style={{flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceContainerHighest, overflow: 'hidden'}}>
                      <View style={{width: `${frac * 100}%`, height: '100%', backgroundColor: colors[c.accent || 'primary'] || colors.primary}} />
                    </View>
                    <Text style={[typescale.labelMedium, webStyle({color: colors.onSurface, fontVariantNumeric: 'tabular-nums', minWidth: 44, textAlign: 'right'})]}>
                      {formatCell(num, c, locale)}
                    </Text>
                  </View>
                );
              }

              if (c.render === 'heat') {
                const [lo, hi] = extents[c.key] || [0, 1];
                const frac = Math.max(0, Math.min(1, (num - lo) / ((hi - lo) || 1)));
                /* Tint carries magnitude and the number stays legible on top, so the cell never depends on
                   colour alone — the same rule the charts follow for series. */
                const accent = colors[c.accent || 'primary'] || colors.primary;
                const rowBg = zebra && ri % 2 === 1 ? colors.surfaceContainerHigh : colors.surface;
                const tint = 0.14 + 0.72 * frac;
                /* The text colour follows the tinted background: onSurface on a strong tint dropped under 4.5:1
                   (axe color-contrast), so the colour is picked for the blended cell, in light, dark and high contrast. */
                const textColor = readableOn(blend(accent, rowBg, tint), [colors.onSurface]);
                return (
                  <View key={c.key} accessibilityRole="cell" style={[...cellStyle, {justifyContent: 'center', minHeight: 32}]}>
                    {/* The tint fills the cell and sits behind the number. It used to be an empty 6px strip
                        with the number absolutely positioned below it, so the two read as separate things. */}
                    <View pointerEvents="none" style={{position: 'absolute', left: 4, right: 4, top: 2, bottom: 2, borderRadius: 6,
                      backgroundColor: accent, opacity: tint}} />
                    <Text style={[typescale.labelMedium, webStyle({color: textColor, fontVariantNumeric: 'tabular-nums', textAlign: align})]}>
                      {formatCell(num, c, locale)}
                    </Text>
                  </View>
                );
              }


              return (
                <Text key={c.key} numberOfLines={numeric ? 1 : 2} accessibilityRole="cell"
                  style={[...cellStyle, typescale.bodyMedium, {
                    color: colors.onSurface, textAlign: align,
                    ...(numeric ? {fontVariantNumeric: 'tabular-nums'} : null),
                  }]}>
                  {numeric && raw !== '' && raw != null && !isNaN(Number(raw)) ? formatCell(Number(raw), c, locale) : String(raw ?? '')}
                </Text>
              );
            })
        );
        const rowStyle = [styles.row, zebra && ri % 2 === 1 ? {backgroundColor: colors.surfaceContainerHigh} : null];
        /* A pressable row is the row itself. It was a row inside a button: the row lost its table (axe
           aria-required-parent) and the button's name, built from raw values, did not match the formatted cells.
           The cells name the row now, as they do for a row that is not pressable. */
        return onRowPress ? (
          <Pressable key={ri} onPress={() => onRowPress(r, ri)} style={rowStyle}
            /* Native has no table roles, so there the row stays a button (the cue that it acts) with a name of the
               formatted values it shows. */
            accessibilityRole={Platform.OS === 'web' ? 'row' : 'button'} accessibilityLabel={Platform.OS === 'web' ? undefined : spokenRow(r)}>
            {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />
              {inner}
            </>)}
          </Pressable>
        ) : <View key={ri} accessibilityRole="row" style={rowStyle}>{inner}</View>;
      })}
    </View>
  );

  return (
    <View style={[styles.root, style]}>
     <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{flexGrow: 1}} {...sidewaysProps}>
      {/* The table is inside the sideways scroller: with the scroller between them it did not own its rows. */}
      <View style={{flexGrow: 1, minWidth: columns.reduce((n, c) => n + colMin(c), 0)}} accessibilityRole="table" accessibilityLabel={title || 'Data table'}>
      <View style={[styles.head, {borderBottomColor: colors.outlineVariant}]} accessibilityRole="row">
        {columns.map(c => {
          const numeric = c.render === 'number' || c.render === 'bar' || c.render === 'heat';
          const align = c.align || (numeric ? 'right' : 'left');
          const sorted = sortKey === c.key;
          const label = (
            <Text numberOfLines={1} style={[typescale.labelMedium, {
              color: sorted ? colors.onSurface : colors.onSurfaceVariant, textAlign: align,
            }]}>
              {c.label || c.key}{sorted ? (sortDir === 'desc' ? '  ↓' : '  ↑') : ''}
            </Text>
          );
          return onSort ? (
            <Pressable key={c.key} onPress={() => press(c)}
              accessibilityRole="columnheader"
              /* The sort state has to be announced, not just drawn as a caret. */
              aria-sort={sorted ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'}
              accessibilityLabel={`${c.label || c.key}, ${sorted ? (sortDir === 'desc' ? 'sorted descending' : 'sorted ascending') : 'not sorted'}`}
              hitSlop={{top: 8, bottom: 8, left: 0, right: 0}}
              style={[styles.cell, {width: c.width, flex: c.width ? undefined : 1, minWidth: colMin(c)}]}>
              {({pressed, hovered, focused}: PressState) => (<>
                <StateLayer color={colors.onSurface} pressed={pressed} hovered={hovered} focused={focused} />
                {label}
              </>)}
            </Pressable>
          ) : (
            <View key={c.key} accessibilityRole="columnheader" style={[styles.cell, {width: c.width, flex: c.width ? undefined : 1, minWidth: colMin(c)}]}>
              {label}
            </View>
          );
        })}
      </View>
      {height ? <ScrollView style={{height}} {...scrollProps} {...(scrolls ? webProps({role: 'rowgroup'}) : null)}>{body}</ScrollView> : body}
      </View>
     </ScrollView>
    </View>
  );
}
