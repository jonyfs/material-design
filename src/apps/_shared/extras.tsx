import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Card} from '../../components/core/Card';
import {ChartTooltip, ChartHit, ChartHitLayer, useChartSelection} from '../../components/charts/ChartTooltip';
import {layout} from './core';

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
 * its reading, so keyboard and touch users get the same numbers a mouse gets from hovering. `per` readings go in
 * each block; on a strip too narrow for 48dp blocks it groups more, so every block stays a touch target.
 */
export function ScrubStrip({labels, values, unit, per: asked}: {labels: string[]; values: number[]; unit: string; per: number}) {
  const {colors, typescale} = useTheme();
  const [w, setW] = React.useState(0);
  const sel = useChartSelection({format: (d) => `${d.label}: ${d.value} ${unit}`});
  const per = layout.scrubPer(values.length, asked, w);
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
            const rest = sel.hitProps({index: i, label: `${labels[i * per]} to ${labels[Math.min(values.length - 1, (i + 1) * per - 1)]}`, value: total}, {x: i * bw, y: 0, w: bw, h: 48}, {maxW: bw});
            return <ChartHit key={i} {...rest} />;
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

