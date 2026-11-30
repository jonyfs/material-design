import React from 'react';
import {View} from '../../rn';
import {Svg, Circle, G} from '../../svg';
import {CircularProgress} from '../../components/collections/CircularProgress';

/**
 * Determinate goal ring. The library spinner has no honest determinate arc, so the arc comes from
 * `renderArc` (react-native-svg). The wrapper carries the progressbar semantics with the current value.
 */
export function GoalRing({pct, size = 96, strokeWidth = 10, label}: {pct: number; size?: number; strokeWidth?: number; label: string}) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min: 0, max: 100, now: clamped, text: `${clamped} percent`}}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped} style={{width: size, height: size}}>
      <CircularProgress indeterminate={false} value={clamped / 100} size={size} strokeWidth={strokeWidth}
        renderArc={({value, size: sz, strokeWidth: sw, color, track}) => {
          const r = (sz - sw) / 2;
          const c = 2 * Math.PI * r;
          return (
            <Svg width={sz} height={sz} aria-hidden>
              <G rotation={-90} origin={`${sz / 2}, ${sz / 2}`}>
                <Circle cx={sz / 2} cy={sz / 2} r={r} stroke={track} strokeWidth={sw} fill="none" />
                <Circle cx={sz / 2} cy={sz / 2} r={r} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} />
              </G>
            </Svg>
          );
        }} />
    </View>
  );
}
