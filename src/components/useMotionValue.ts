import React from 'react';
import {Animated, Platform, useReducedMotion} from '../rn';
import {moveTo} from '../reducedMotion';
import {toRNSpring} from '../theme/spring.js';
import {snaps} from './motionPolicy.js';
import type {MotionKind} from './motionPolicy.js';

export type {MotionKind} from './motionPolicy.js';

export type MotionValueOptions = {
  /** A spring token, for example `useTheme().motion.spring.expressiveFastSpatial`. Its `damping` is a ratio; the hook converts it. */
  spring: {damping: number; stiffness: number; mass?: number};
  /** `spatial` for translate, scale, size and shape; `effects` for opacity and colour. Decides what reduced motion does. */
  kind: MotionKind;
  /**
   * Run on the native driver on a device. Only for a value that feeds nothing but opacity and transform: a layout
   * style on the native driver throws. Fixed for the life of the value.
   */
  native?: boolean;
  /** Where the value is at mount, to spring from there to `target`. Read once: a later change does nothing. */
  from?: number;
};

/**
 * An `Animated.Value` that follows `target` on a spring.
 *
 *     const {motion} = useTheme();
 *     const scale = useMotionValue(pressed ? 0.9 : 1, {spring: motion.spring.expressiveFastSpatial, kind: 'spatial'});
 *     <Animated.View style={{transform: [{scale}]}} />
 *
 * - It starts at `target`, so nothing animates on mount, unless `from` says where to start.
 * - A new `target` mid-flight carries on from the current position, and on the JS driver from the current velocity.
 *   A new `spring` alone does not restart it; the next move uses it.
 * - Reduced motion: `spatial` jumps to the target, `effects` keep their spring. A component that both moves and
 *   recolours therefore needs two values, one of each kind.
 *
 * It moves only when `target` changes. A value a gesture drags is set by hand, so use `moveTo` for that.
 */
export function useMotionValue(target: number, {spring, kind, native = false, from = target}: MotionValueOptions): Animated.Value {
  const snap = snaps(kind, useReducedMotion());
  const value = React.useRef(new Animated.Value(from)).current;
  const latest = React.useRef(spring);
  latest.current = spring;
  /** Where the value is, or is heading. */
  const goal = React.useRef<number | null>(from);
  React.useEffect(() => {
    if (goal.current === target && !snap) return;
    goal.current = target;
    // Never stop the value first: Animated hands the running spring's velocity to the next one only while it is attached.
    moveTo(value, target, snap, () => Animated.spring(value, {toValue: target, ...toRNSpring(latest.current), useNativeDriver: native && Platform.OS !== 'web'}));
  }, [target, snap, native, value]);
  React.useEffect(() => () => {
    value.stopAnimation();
    goal.current = null; // effects that run again on the same instance (StrictMode, Activity) finish the move
  }, [value]);
  return value;
}
