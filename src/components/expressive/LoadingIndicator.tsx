import React from 'react';
import {View, Animated, StyleSheet, useReducedMotion} from '../../rn';
import {Svg, Path} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';
import {shapePoints, lerpPoints, pointsToPath} from './MaterialShape';

/**
 * The Expressive loading indicator: a shape that morphs through the shape library and rotates,
 * rather than a spinning arc.
 *
 * The web version was a CSS animation on a `::before`; neither survives the port, so the morph runs
 * off an `Animated.Value` driving a path recomputed per frame. The sequence is the published one —
 * a soft cycle through cookie, clover and burst forms — and it loops indefinitely.
 *
 * `contained` puts it inside a primary-container circle, which is the form used when the indicator
 * sits on a busy surface and needs its own ground.
 *
 * Honours reduced motion by holding the first shape still. A morphing spinner is exactly the kind of
 * continuous non-essential motion that setting exists to stop.
 */
export interface LoadingIndicatorProps {
  size?: number;
  /** Wrap in a primary-container circle — for use over busy surfaces. */
  contained?: boolean;
  color?: string;
  /** Spoken name of the indicator. Defaults to "Loading"; pass a translation or a more specific message. */
  accessibilityLabel?: string;
  style?: object;
}

const SEQUENCE = ['cookie4', 'cookie7', 'clover4', 'softBurst', 'cookie9', 'cookie4'];
const STEP_MS = 650;

const styles = StyleSheet.create({
  contained: {alignItems: 'center', justifyContent: 'center'},
});

export function LoadingIndicator({size = 48, contained = false, color, accessibilityLabel = 'Loading', style}: LoadingIndicatorProps) {
  const {colors, shape} = useTheme();
  const glyph = size * (contained ? 0.58 : 1);
  const tint = color || (contained ? colors.onPrimaryContainer : colors.primary);

  /* Sampled once: every shape in the library is sampled to the same point count in the same order,
     so morphing is a plain lerp between two point sets and never needs re-sampling. */
  const frames = React.useMemo(() => SEQUENCE.map((n) => shapePoints(n)), []);
  const [t, setT] = React.useState(0);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    if (reduced) {
      setT(0);
      return undefined;
    }
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      setT(((Date.now() - start) / STEP_MS) % (frames.length - 1));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frames.length, reduced]);

  const i = Math.floor(t);
  /* `t` stays below `frames.length - 1`, so `from` always exists; `to` wraps to the first frame. */
  const from = frames[i];
  const to = frames[i + 1] ?? frames[0];
  const d = from && to ? pointsToPath(lerpPoints(from, to, t - i), glyph) : '';

  const indicator = (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={contained ? null : style}>
      <Svg width={glyph} height={glyph} viewBox={`0 0 ${glyph} ${glyph}`}>
        <Path d={d} fill={tint} />
      </Svg>
    </View>
  );

  if (!contained) return indicator;

  return (
    <View
      style={[
        styles.contained,
        {width: size, height: size, borderRadius: shape.full, backgroundColor: colors.primaryContainer},
        style,
      ]}>
      {indicator}
    </View>
  );
}
