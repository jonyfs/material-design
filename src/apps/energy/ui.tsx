import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Card} from '../../components/core/Card';
import {ChartTooltip, ChartHit, ChartHitLayer, useChartSelection} from '../../components/charts/ChartTooltip';

/** Hides a purely decorative node from assistive tech so a row's name equals its visible text. */
export function Deco({children}: {children: React.ReactNode}) {
  return <View {...({'aria-hidden': true} as object)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{children}</View>;
}

/** Card with a title and a one-line summary above its content. Charts get the summary as visible text. */
export function Panel({title, summary, children, action}: {title: string; summary?: string; children: React.ReactNode; action?: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return (
    <Card variant="outlined" style={{padding: 16, gap: 8}}>
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
        <Text accessibilityRole="header" style={[typescale.titleSmall, {color: colors.onSurface, flexShrink: 1}]}>{title}</Text>
        {action}
      </View>
      {summary ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{summary}</Text> : null}
      {children}
    </Card>
  );
}

/**
 * A strip of pressable blocks under a chart. Pressing, hovering or focusing a block shows a ChartTooltip with
 * its reading, so keyboard and touch users get the same numbers a mouse gets from hovering.
 */
export function ScrubStrip({labels, values, unit, per}: {labels: string[]; values: number[]; unit: string; per: number}) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const sel = useChartSelection({format: (d) => `${d.label}: ${d.value} ${unit}`});
  const blocks = Math.ceil(values.length / per);
  const bw = w / blocks;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{height: 48, marginTop: 4}}>
      <View style={{flexDirection: 'row', height: 48, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.outlineVariant}}>
        {Array.from({length: blocks}, (_, i) => (
          <View key={i} style={{flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: i % 2 ? colors.surfaceContainerLow : colors.surfaceContainer}}>
            <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant}]}>{labels[i * per]}</Text>
          </View>
        ))}
      </View>
      {w > 0 ? (
        <ChartHitLayer>
          {Array.from({length: blocks}, (_, i) => {
            const slice = values.slice(i * per, (i + 1) * per);
            const total = Math.round(slice.reduce((s, v) => s + v, 0) * 100) / 100;
            const {key, ...rest} = sel.hitProps({index: i, label: `${labels[i * per]} to ${labels[Math.min(values.length - 1, (i + 1) * per - 1)]}`, value: total}, {x: i * bw, y: 0, w: bw, h: 48}) as any;
            return <ChartHit key={key} {...rest} />;
          })}
        </ChartHitLayer>
      ) : null}
      <ChartTooltip active={sel.active} describe={sel.describe} width={w} />
    </View>
  );
}

/** A screen with overlays (dialog, sheet, palette). The overlay is a sibling of the scroller, so its scrim covers the whole screen and does not scroll away. */
export function WithOverlay({children, overlay}: {children: React.ReactNode; overlay: React.ReactNode}) {
  return <View style={{flex: 1}}>{children}{overlay}</View>;
}

/**
 * Same API as the shell's `Grid`, but it keeps the last non-zero width. The shell's Grid drops to zero children when its
 * section is hidden (compact layout with a detail open), so on Back the cards remount and the focus that the shell
 * returns to the invoking button is lost. Keeping the width keeps the nodes.
 */
export function Grid({children, minItem = 240, gap = 12}: {children: React.ReactNode; minItem?: number; gap?: number}) {
  const [w, setW] = React.useState(0);
  const cols = Math.max(1, Math.floor((w + gap) / (minItem + gap)));
  const items = React.Children.toArray(children);
  return (
    <View onLayout={(e) => { const n = e.nativeEvent.layout.width; if (n > 0) setW(n); }} style={{flexDirection: 'row', flexWrap: 'wrap', gap}}>
      {w > 0 ? items.map((c, i) => <View key={i} style={{width: (w - gap * (cols - 1)) / cols}}>{c}</View>) : null}
    </View>
  );
}
