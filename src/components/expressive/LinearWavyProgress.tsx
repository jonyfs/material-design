import React from 'react';
import {View, StyleSheet, useReducedMotion} from '../../rn';
import {Svg, Path, Line, Rect, ClipPath, Defs, G} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';
import {SoftPulse} from '../SoftPulse';

/**
 * Wavy progress indicators (M3 Expressive).
 *
 * The active track is a sine wave rather than a straight line: it scrolls while the process runs and
 * FLATTENS as the bar completes, which is the "arriving" cue and the reason to use these over the
 * plain indicators. Paths come from the wave equation, not from drawn art, so amplitude, wavelength
 * and size stay in the caller's control.
 *
 * Both take `react-native-svg` through the SVG seam — RN cannot stroke a path without it. Both honour
 * reduced motion by holding the wave still; the shape still communicates progress, only the scroll
 * stops, and an indeterminate indicator fades instead.
 */

function sinePath(width: number, height: number, amplitude: number, wavelength: number, phase: number) {
  const mid = height / 2;
  let d = '';
  for (let x = 0; x <= width; x += 2) {
    const y = mid + amplitude * Math.sin(((x + phase) / wavelength) * Math.PI * 2);
    d += (x === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(2);
  }
  return d;
}

/** Drives the scroll phase, or holds at 0 under reduced motion. */
function usePhase(wavelength: number, speed = 0.045) {
  const [phase, setPhase] = React.useState(0);
  const reduced = useReducedMotion();
  /* Reset while rendering, so the wave also restarts from 0 when motion comes back. */
  if (reduced && phase !== 0) setPhase(0);
  React.useEffect(() => {
    if (reduced) return undefined;
    let raf = 0;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      setPhase((p) => (p + (now - last) * speed) % wavelength);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [wavelength, speed, reduced]);
  return phase;
}

export interface LinearWavyProgressProps {
  /** 0–1 for determinate. Omit for the indeterminate form. */
  value?: number;
  amplitude?: number;
  wavelength?: number;
  thickness?: number;
  width?: number;
  /** Names the bar for screen readers. Defaults to "Progress", or "Loading" when indeterminate. */
  accessibilityLabel?: string;
  style?: object;
}

export function LinearWavyProgress({
  value, amplitude = 3, wavelength = 26, thickness = 4, width = 320, accessibilityLabel, style,
}: LinearWavyProgressProps) {
  const {colors} = useTheme();
  const indeterminate = value === undefined || value === null;
  const height = amplitude * 2 + thickness * 2;
  const phase = usePhase(wavelength);
  const reduced = useReducedMotion();

  /* The wave settles flat as the bar completes — that flattening IS the arrival cue. */
  const amp = indeterminate ? amplitude : amplitude * (1 - (value as number));
  const activeW = indeterminate ? width * 0.4 : width * (value as number);
  /* Held at phase 0 the sweep sits wholly left of the track, so the still form is centred. */
  const offset = !indeterminate ? 0
    : reduced ? width * 0.3
    : ((phase / wavelength) * (width * 1.4)) % (width * 1.4) - width * 0.4;
  /* `useId`, not `Math.random()` in a memo: stable across renders and between server and client, and
     pure (the React Compiler lint rejects the random). React's ids carry `:` or `«»`, which break a
     `url(#…)` reference, so only word characters and `-` are kept. */
  const clipId = 'wavy' + React.useId().replace(/[^\w-]/g, '');

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel || (indeterminate ? 'Loading' : 'Progress')}
      accessibilityValue={indeterminate ? undefined : {min: 0, max: 100, now: Math.round((value as number) * 100)}}
      style={style}>
      <SoftPulse on={indeterminate && reduced}>
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <ClipPath id={clipId}>
              <Rect x={offset} y="0" width={activeW} height={height} />
            </ClipPath>
          </Defs>
          <Line
            x1="0" y1={height / 2} x2={width} y2={height / 2}
            stroke={colors.surfaceContainerHighest}
            strokeWidth={thickness}
            strokeLinecap="round"
          />
          <G clipPath={`url(#${clipId})`}>
            <Path
              d={sinePath(width, height, amp, wavelength, phase)}
              fill="none"
              stroke={colors.primary}
              strokeWidth={thickness}
              strokeLinecap="round"
            />
          </G>
        </Svg>
      </SoftPulse>
    </View>
  );
}

export interface CircularWavyProgressProps {
  /** 0–1 for determinate. Omit for the indeterminate form. */
  value?: number;
  size?: number;
  amplitude?: number;
  lobes?: number;
  thickness?: number;
  /** Names the bar for screen readers. Defaults to "Progress", or "Loading" when indeterminate. */
  accessibilityLabel?: string;
  style?: object;
}

/** A scalloped ring whose wave flattens as it fills. */
export function CircularWavyProgress({
  value, size = 48, amplitude = 2.5, lobes = 10, thickness = 4, accessibilityLabel, style,
}: CircularWavyProgressProps) {
  const {colors} = useTheme();
  const indeterminate = value === undefined || value === null;
  const r = size / 2 - thickness / 2 - amplitude;
  const c = size / 2;
  const amp = indeterminate ? amplitude : amplitude * (1 - (value as number));
  const phase = usePhase(Math.PI * 2, 0.0018);
  const reduced = useReducedMotion();

  let d = '';
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const rr = r + amp * Math.sin(t * lobes + phase);
    d += (i === 0 ? 'M' : 'L') +
      (c + rr * Math.cos(t - Math.PI / 2)).toFixed(2) + ' ' +
      (c + rr * Math.sin(t - Math.PI / 2)).toFixed(2);
  }
  d += 'Z';

  const circumference = 2 * Math.PI * r;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel || (indeterminate ? 'Loading' : 'Progress')}
      accessibilityValue={indeterminate ? undefined : {min: 0, max: 100, now: Math.round((value as number) * 100)}}
      style={[{width: size, height: size}, style]}>
      <SoftPulse on={indeterminate && reduced}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Path
            d={d}
            fill="none"
            stroke={colors.primary}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={
              indeterminate
                ? `${circumference * 0.7} ${circumference}`
                : `${circumference * (value as number)} ${circumference}`
            }
          />
        </Svg>
      </SoftPulse>
    </View>
  );
}
