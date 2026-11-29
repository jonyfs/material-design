import React from 'react';
import {View, Animated, StyleSheet, Platform} from '../../rn.jsx';

/**
 * The "connected mass" micro-interaction: pressing a child scales it down and nudges its neighbours
 * outward, so a row of controls behaves like objects that touch each other.
 *
 * On the web this was a CSS transition on a `linear()` spring easing. React Native has no CSS, so the
 * spring is real: `Animated.spring` with a low damping ratio (ζ≈0.34), which is what produces the
 * overshoot. That is closer to the intent than the web version was — the web had to approximate a
 * spring with a sampled curve, and RN just runs one.
 *
 * Use it on a small, deliberate group — a toolbar, a segmented control. On a long list the neighbour
 * push reads as instability rather than as physics.
 *
 * Press detection is `onTouchStart`/`onTouchEnd`/`onTouchCancel`. Those are real React Native View
 * props and they fire on ancestors whatever holds the responder, which is exactly what a wrapper that
 * must not steal its child's press needs. The first version used DOM `onPointerDown` instead — not an
 * RN prop at all, so nothing animated on device, and nothing animated in the preview either. A press
 * effect that never fires is worse than no press effect: the component reads as inert.
 *
 * Honours reduced motion by not animating at all.
 */
export interface ElasticRowProps {
  children?: React.ReactNode;
  style?: object;
}

const SPRING = {damping: 0.34, stiffness: 700, mass: 1, useNativeDriver: true};

function useReducedMotion() {
  return React.useMemo(
    () =>
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
}

export function ElasticRow({children, style}: ElasticRowProps) {
  const items = React.Children.toArray(children);
  const reduced = useReducedMotion();
  const [pressed, setPressed] = React.useState<number | null>(null);

  /* One value per child, allocated once — allocating inside the render would reset the animation
     every frame it runs. */
  const values = React.useRef(items.map(() => new Animated.Value(0))).current;

  React.useEffect(() => {
    if (reduced) return;
    items.forEach((_, i) => {
      const target = pressed === null ? 0 : i === pressed ? -1 : i < pressed ? -0.5 : 0.5;
      Animated.spring(values[i], {toValue: target, ...SPRING}).start();
    });
  }, [pressed, reduced, items.length, values]);

  return (
    <View
      style={[{flexDirection: 'row', alignItems: 'center', gap: 12}, style]}
      onTouchEnd={() => setPressed(null)}
      onTouchCancel={() => setPressed(null)}>
      {items.map((child, i) => (
        <Animated.View
          key={i}
          onTouchStart={() => setPressed(i)}
          style={{
            transform: [
              {translateX: values[i].interpolate ? values[i].interpolate({inputRange: [-1, 0, 1], outputRange: [-6, 0, 6]}) : 0},
              {scale: pressed === i && !reduced ? 0.93 : 1},
            ],
          }}>
          {child}
        </Animated.View>
      ))}
    </View>
  );
}

/** A single element that springs on press, with no neighbour effect. */
export function ElasticPress({children, style}: ElasticRowProps) {
  const [on, setOn] = React.useState(false);
  const reduced = useReducedMotion();
  return (
    <View
      onTouchStart={() => setOn(true)}
      onTouchEnd={() => setOn(false)}
      onTouchCancel={() => setOn(false)}
      style={[{transform: [{scale: on && !reduced ? 0.93 : 1}]}, style]}>
      {children}
    </View>
  );
}
