import React from 'react';
import {View, Animated, Easing, Platform, StyleSheet, useReducedMotion} from '../../rn';
import {Svg, Path} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';
import {easing} from '../../theme/easing.js';
import {webStyle} from '../../webStyle';
import {shapePoints, lerpPoints, pointsToPath} from './MaterialShape';
import {SPIN_MS, startMorph} from './loadingMorph';
import {PULSE_MS, PULSE_FADED as FADED} from '../SoftPulse';
import {REDUCED_QUERY} from '../../reducedMotion';

/**
 * The Expressive loading indicator: a shape that morphs through the shape library and rotates,
 * rather than a spinning arc.
 *
 * The sequence is a soft cycle through cookie, clover and burst forms, and it loops indefinitely. Each shape morphs into the
 * next and then holds. React does not render while it runs: the path is written to the drawn element during a morph, nothing
 * is computed during a hold, and the turn runs on the native driver on a device and as a CSS animation on the web (there an
 * `Animated` transform would render React on every frame).
 *
 * `contained` puts it inside a primary-container circle, which is the form used when the indicator
 * sits on a busy surface and needs its own ground.
 *
 * Reduced motion: no turn and no morph, the first shape fades slowly instead. A still cookie reads as a decoration or a
 * stopped app, because this form has no track or arc that says "progress"; a fade travels no distance. Server HTML follows
 * the OS preference by CSS until it hydrates.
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
const EASE = easing('emphasized', Easing);
const web = Platform.OS === 'web';

const styles = StyleSheet.create({
  contained: {alignItems: 'center', justifyContent: 'center'},
});

const looping = {animationIterationCount: 'infinite'};
const webMotion = web ? StyleSheet.create({
  spin: webStyle({
    ...looping, animationDuration: `${SPIN_MS}ms`, animationTimingFunction: 'linear',
    animationKeyframes: {'0%': {transform: 'rotate(0deg)'}, '100%': {transform: 'rotate(360deg)'}},
  }),
  pulse: webStyle({
    ...looping, animationDuration: `${PULSE_MS}ms`, animationTimingFunction: 'ease-in-out', animationDirection: 'alternate',
    animationKeyframes: {'0%': {opacity: 1}, '100%': {opacity: FADED}},
  }),
}) : null;

/* Server HTML turns by CSS alone and cannot know the preference, nor can `useReducedMotion` until it has hydrated. So
   until then CSS decides: a media rule swaps the turn for the fade. The rule and its mark are gone after hydration, and
   the hook (with `__mdReducedMotion`, which CSS cannot see) decides. */
const serverCss = `@media ${REDUCED_QUERY}{[data-md-server-spin]{animation:md-server-pulse ${PULSE_MS}ms ease-in-out infinite alternate!important}}`
  + `@keyframes md-server-pulse{from{opacity:1}to{opacity:${FADED}}}`;
const serverMark = {dataSet: {mdServerSpin: ''}} as object;
const never = () => () => {};
/** False in a server render and while its HTML hydrates, true from then on and in a client-only mount. */
const useHydrated = () => React.useSyncExternalStore(never, () => true, () => false);

/** The endless part: a turn, or a fade under reduced motion. Its children are never rendered again by it. */
function Endless({reduced, size, children}: {reduced: boolean; size: number; children: React.ReactNode}) {
  const phase = React.useRef(new Animated.Value(0)).current;
  const hydrated = useHydrated();
  React.useEffect(() => {
    if (web) return undefined;
    phase.setValue(0);
    const to = (toValue: number, duration: number, ease: (t: number) => number) => Animated.timing(phase, {toValue, duration, easing: ease, useNativeDriver: true});
    const fade = Easing.inOut(Easing.ease);
    const loop = Animated.loop(reduced ? Animated.sequence([to(1, PULSE_MS, fade), to(0, PULSE_MS, fade)]) : to(1, SPIN_MS, Easing.linear));
    loop.start();
    return () => loop.stop();
  }, [reduced, phase]);
  /* As large as the shape: stretched across a column, the turn would swing it around the middle of the row. */
  const box = {width: size, height: size};
  if (webMotion) {
    return (
      <View {...(hydrated ? null : serverMark)} style={[box, reduced ? webMotion.pulse : webMotion.spin]}>
        {hydrated ? null : React.createElement('style', null, serverCss)}
        {children}
      </View>
    );
  }
  const style = reduced
    ? {opacity: phase.interpolate({inputRange: [0, 1], outputRange: [1, FADED]})}
    : {transform: [{rotate: phase.interpolate({inputRange: [0, 1], outputRange: ['0deg', '360deg']})}]};
  /* A new view when the mode changes: one that ran on the native driver keeps its last native transform. */
  return <Animated.View key={reduced ? 'pulse' : 'spin'} style={[box, style]}>{children}</Animated.View>;
}

/** Writes `d` to the drawn path without a render. react-native-svg takes the props under `style` on the web. */
function writePath(path: React.ComponentRef<typeof Path> | null, d: string) {
  path?.setNativeProps((web ? {style: {d}} : {d}) as Parameters<typeof path.setNativeProps>[0]);
}

export function LoadingIndicator({size = 48, contained = false, color, accessibilityLabel = 'Loading', style}: LoadingIndicatorProps) {
  const {colors, shape} = useTheme();
  const glyph = size * (contained ? 0.58 : 1);
  const tint = color || (contained ? colors.onPrimaryContainer : colors.primary);

  /* Sampled once: every shape in the library is sampled to the same point count in the same order,
     so morphing is a plain lerp between two point sets and never needs re-sampling. */
  const frames = React.useMemo(() => SEQUENCE.map((n) => shapePoints(n)), []);
  const reduced = useReducedMotion();
  const path = React.useRef<React.ComponentRef<typeof Path>>(null);
  /** The shape on screen. A render for another reason (a new colour) draws this one, not the first. */
  const points = React.useRef(frames[0] ?? []);
  const box = React.useRef(glyph);
  box.current = glyph;

  React.useEffect(() => {
    const show = (next: typeof points.current) => {
      points.current = next;
      writePath(path.current, pointsToPath(next, box.current));
    };
    const first = frames[0] ?? [];
    if (reduced) {
      show(first);
      return undefined;
    }
    return startMorph(frames.length - 1, EASE, (step, t) => show(lerpPoints(frames[step] ?? first, frames[step + 1] ?? first, t)));
  }, [frames, reduced]);

  const indicator = (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={contained ? null : style}>
      <Endless reduced={reduced} size={glyph}>
        <Svg width={glyph} height={glyph} viewBox={`0 0 ${glyph} ${glyph}`}>
          <Path ref={path} d={pointsToPath(points.current, glyph)} fill={tint} />
        </Svg>
      </Endless>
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
