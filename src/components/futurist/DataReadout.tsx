import React from 'react';
import {View, Text, StyleSheet, Platform, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {ScreenReaderOnly} from '../core/SpokenText';
import {spokenProps} from '../core/spokenMap.js';
import {tweenFrame} from './readout-decimals.js';
import {textFace} from '../../theme/typeface.js';
import {webFontStack} from './fontStack.js';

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
  /** Overrides the spoken name, which is built from label, value, unit and trend by default. */
  accessibilityLabel?: string;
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
  label, value, unit, trend, size = 'md', accent = 'primary', live = false, accessibilityLabel, style,
}: DataReadoutProps) {
  const theme = useTheme();
  const {colors} = theme;
  const reduced = useReducedMotion();
  const [shown, setShown] = React.useState(value);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the snap branch of the tween effect: `shown` is also where the next tween starts
    if (!live || reduced || typeof value !== 'number' || typeof shown !== 'number') { setShown(value); return undefined; }
    let raf = 0;
    const from = shown as number;
    /* Mid-tween frames keep the precision of the end points: an integer readout never shows 73.41 on its way,
       and the last frame is the exact value. */
    const start = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - start) / 400);
      setShown(tweenFrame(from, value as number, k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, live, reduced]);

  /* A `typescale.mono` set through `ThemeContext` still wins, as its type offers it. On the web a generic monospace goes
     behind the theme's face, so figures stay tabular if it does not load. On device a family is one name: without one,
     Menlo exists only on Apple platforms and Android's generic `monospace` is the match. */
  const face = theme.typescale?.mono?.fontFamily || textFace(theme, 'mono').fontFamily;
  const mono = Platform.OS === 'web'
    ? webFontStack(face, 'ui-monospace, monospace')
    : face || Platform.select({ios: 'Menlo', default: 'monospace'});

  const tint = colors[accent] || colors.primary;
  /* One accessible unit, named from the target value (not the tweening frame), so a screen reader hears
     "Core temperature: 72.4 °C" once instead of three loose texts. The SpokenText pattern: on device the root is
     one accessible element with that label; on the web the drawn texts are aria-hidden and a visually hidden
     node carries the phrase (a group's aria-label would be read on top of its children). */
  const name = accessibilityLabel ?? [
    label ? `${label}: ` : '',
    String(value ?? ''),
    unit ? ` ${unit}` : '',
    trend ? `, ${trend.direction} ${trend.label}` : '',
  ].join('');
  const spoken = spokenProps(name, Platform.OS);
  const drawn = spoken.shown as object;

  return (
    <View {...(spoken.container as object)} style={[styles.root, style]}>
      {spoken.hiddenText ? <ScreenReaderOnly>{spoken.hiddenText}</ScreenReaderOnly> : null}
      {label ? (
        <Text {...drawn} style={[styles.label, {fontFamily: mono, color: colors.onSurfaceVariant}]}>{label}</Text>
      ) : null}
      <View {...drawn} style={styles.valueRow}>
        <Text style={[styles.value, {fontFamily: mono, fontSize: VALUE_SIZE[size], lineHeight: VALUE_SIZE[size] * 1.2, color: tint}]}>
          {shown}
        </Text>
        {unit ? (
          <Text style={[styles.unit, {fontFamily: mono, color: colors.onSurfaceVariant}]}>{unit}</Text>
        ) : null}
      </View>
      {trend ? (
        <Text {...drawn} style={[styles.trend, {fontFamily: mono, color: trend.direction === 'up' ? colors.tertiary : colors.error}]}>
          {trend.direction === 'up' ? '\u25B2' : '\u25BC'} {trend.label}
        </Text>
      ) : null}
    </View>
  );
}
