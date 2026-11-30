import React from 'react';
import {View, Platform, useWindowDimensions} from '../rn';
import {webProps, webStyle} from '../webStyle';
import {minTargetFor, slopBox, type Slop} from './targetSlop';

/**
 * The extended touch target on the web. `hitSlop` is honoured on device but react-native-web ignores
 * it, so a 40dp button was a 40dp target there. This draws an invisible, absolutely positioned child
 * that reaches `slop` past the pressable's edge: presses on it count as presses on the pressable,
 * and it takes no space, so layout does not move. On device it renders nothing (hitSlop does the job).
 * An absolute child is placed from the padding edge, inside the pressable's border, so a bordered control
 * passes its `border` width and the reach is measured from the outer edge (an outlined control measured
 * 2dp short of its slop before).
 */
export function TouchTarget({slop, border = 0}: {slop: Slop | undefined; border?: number}) {
  if (Platform.OS !== 'web' || !slop) return null;
  return (
    <View
      {...webProps({'aria-hidden': true, dataSet: {mdTouchTarget: ''}})}
      style={webStyle({position: 'absolute', top: -slop.top - border, bottom: -slop.bottom - border, left: -slop.left - border, right: -slop.right - border})}
    />
  );
}

/** Overrides the text size the minimum target follows. Apps read it from the system (the default); a story or a
 * test sets it to see the target at 150% or 200% text. */
export const TextScaleContext = React.createContext<number | undefined>(undefined);

/** `48 × clamp(fontScale, 1, 2)`: the minimum extended target at the user's text size. Layout is unchanged,
 * only the invisible target grows. `override` wins over the context and the system setting. */
export function useMinTarget(override?: number): number {
  const ctx = React.useContext(TextScaleContext);
  const sys = useWindowDimensions().fontScale;
  return override ?? minTargetFor(ctx ?? sys);
}

/** The slop for a control `width` x `height` dp at the user's text size, capped per side so a dense row never
 * overlaps. This is the one call a component makes: pass the result to `hitSlop` (device) and to `TouchTarget`
 * (web). `undefined` means the control already reaches the minimum. */
export function useSlop(width: number, height: number, maxEach: {x?: number; y?: number} = {}, minTarget?: number): Slop | undefined {
  const min = useMinTarget(minTarget);
  return slopBox(width, height, min, maxEach);
}
