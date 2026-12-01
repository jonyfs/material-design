import React from 'react';
import {View, Text, StyleSheet, Platform, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * A live numeric value in the "instrument panel" idiom: uppercase micro-label, monospaced figures,
 * tabular numerals.
 *
 * Tabular figures are the whole point. Without them each digit has its own width, so a ticking value
 * jitters horizontally and stops being readable — the exact opposite of what a readout is for. On
 * React Native this needs `fontVariant: ['tabular-nums']`, which is a real RN style prop and NOT the
 * CSS `font-variant-numeric` string; the web spelling is silently ignored on device.
 *
 * `live` animates toward changes rather than snapping. Use it only for values that actually change —
 * on a static number it is animation for its own sake.
 */
export interface DataReadoutProps {
  label?: string;
  value?: string | number;
  unit?: string;
  trend?: {direction: 'up' | 'down'; label: string};
  size?: 'sm' | 'md' | 'lg';
  accent?: 'primary' | 'secondary' | 'tertiary' | 'error';
  /** Animate toward changes instead of snapping. Numeric values only. */
  live?: boolean;
  style?: object;
}

const VALUE_SIZE = {sm: 18, md: 28, lg: 44};

const styles = StyleSheet.create({
  root: {gap: 2},
  label: {fontSize: 11, lineHeight: 16, letterSpacing: 0.9, textTransform: 'uppercase'},
  valueRow: {flexDirection: 'row', alignItems: 'baseline', gap: 4},
  /* fontVariant is the RN prop; the CSS `font-variant-numeric` string does nothing on device. */
  value: {fontVariant: ['tabular-nums']},
  unit: {fontSize: 14},
  trend: {fontSize: 12},
});

export function DataReadout({
  label, value, unit, trend, size = 'md', accent = 'primary', live = false, style,
}: DataReadoutProps) {
  const {colors, typescale} = useTheme();
  const reduced = useReducedMotion();
  const [shown, setShown] = React.useState(value);

  React.useEffect(() => {
    if (!live || reduced || typeof value !== 'number' || typeof shown !== 'number') { setShown(value); return undefined; }
    let raf = 0;
    const from = shown as number;
    const start = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - start) / 400);
      setShown(Number((from + ((value as number) - from) * (1 - (1 - k) ** 3)).toFixed(2)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, live, reduced]);

  const mono = typescale?.mono?.fontFamily || (Platform.OS === 'web' ? 'ui-monospace, monospace' : 'Menlo');
  const tint = colors[accent] || colors.primary;

  return (
    <View style={[styles.root, style]}>
      {label ? (
        <Text style={[styles.label, {fontFamily: mono, color: colors.onSurfaceVariant}]}>{label}</Text>
      ) : null}
      <View style={styles.valueRow}>
        <Text style={[styles.value, {fontFamily: mono, fontSize: VALUE_SIZE[size], lineHeight: VALUE_SIZE[size] * 1.2, color: tint}]}>
          {shown}
        </Text>
        {unit ? (
          <Text style={[styles.unit, {fontFamily: mono, color: colors.onSurfaceVariant}]}>{unit}</Text>
        ) : null}
      </View>
      {trend ? (
        <Text style={[styles.trend, {fontFamily: mono, color: trend.direction === 'up' ? colors.tertiary : colors.error}]}>
          {trend.direction === 'up' ? '\u25B2' : '\u25BC'} {trend.label}
        </Text>
      ) : null}
    </View>
  );
}
