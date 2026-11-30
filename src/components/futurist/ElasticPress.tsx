import React from 'react';
import {View, Animated, StyleSheet, Platform} from '../../rn';
import {isDisabledTarget} from './press-target.js';
import {nudgeFor, ELASTIC_SPRING} from './elastic-value.js';

/**
 * The "connected mass" micro-interaction: pressing a child scales it down and nudges its neighbours
 * outward, so a row of controls behaves like objects that touch each other.
 *
 * On the web this was a CSS transition on a `linear()` spring easing. React Native has no CSS, so the
 * spring is real: `Animated.spring` with a low damping ratio (ζ=0.34, stiffness 700), which is what
 * produces the overshoot: about 33% past the target, two or three decaying swings, settled in under a second. That is closer to the intent than the web version was — the web had to approximate a
 * spring with a sampled curve, and RN just runs one.
 *
 * Use it on a small, deliberate group — a toolbar, a segmented control. On a long list the neighbour
 * push reads as instability rather than as physics.
 *
 * Press detection has two paths. On a touch screen it is `onTouchStart`/`onTouchEnd`/`onTouchCancel`. On
 * the web it also listens (DOM listeners on the host node, since react-native-web does not forward
 * pointer props) for `pointerdown`/`pointerup`/`pointercancel`, so a mouse or pen presses it too, and
 * for Enter and Space `keydown`/`keyup`, so a keyboard press on a focused child springs it as well.
 * Native builds skip the DOM path. The touch props stay because they are real React Native View props
 * that fire on ancestors whatever holds the responder, which a wrapper that must not steal its child's
 * press needs. An earlier version used DOM `onPointerDown` as a JSX prop, which react-native-web drops,
 * so nothing animated; the DOM listeners here are attached to the host node instead.
 *
 * Honours reduced motion by not animating at all.
 */
export interface ElasticRowProps {
  children?: React.ReactNode;
  style?: object;
}

/* Damping RATIO 0.34, converted to the coefficient `Animated.spring` reads (see theme/spring.js). */
const SPRING = {...ELASTIC_SPRING, useNativeDriver: true};

/**
 * Web-only press tracking for mouse, pen and keyboard. `onDown(el)` gets the element the press began
 * on; `onUp` fires on release, cancel, or the pointer leaving the window. A no-op off the web.
 */
function useWebPress(
  ref: React.RefObject<any>,
  onDown: (target: Element) => void,
  onUp: () => void,
) {
  const cb = React.useRef({onDown, onUp});
  cb.current = {onDown, onUp};
  React.useEffect(() => {
    const node = ref.current as Element | null;
    if (Platform.OS !== 'web' || !node || typeof node.addEventListener !== 'function') return;
    const down = (e: Event) => cb.current.onDown(e.target as Element);
    const up = () => cb.current.onUp();
    const key = (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && !e.repeat;
    const keyDown = (e: Event) => { if (key(e as KeyboardEvent) && !isDisabledTarget(e.target)) down(e); };
    const keyUp = (e: Event) => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') up(); };
    node.addEventListener('pointerdown', down);
    node.addEventListener('keydown', keyDown);
    node.addEventListener('keyup', keyUp);
    node.addEventListener('pointercancel', up);
    node.addEventListener('blur', up, true);
    /* Release anywhere: the pointer can leave the element, or the window, before it lifts. */
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('keydown', keyDown);
      node.removeEventListener('keyup', keyUp);
      node.removeEventListener('pointercancel', up);
      node.removeEventListener('blur', up, true);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [ref]);
}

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
  const rowRef = React.useRef<any>(null);
  useWebPress(
    rowRef,
    (target) => {
      const hit = target.closest?.('[data-elastic-index]');
      if (hit) setPressed(Number(hit.getAttribute('data-elastic-index')));
    },
    () => setPressed(null),
  );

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
      ref={rowRef}
      style={[{flexDirection: 'row', alignItems: 'center', gap: 12}, style]}
      onTouchEnd={() => setPressed(null)}
      onTouchCancel={() => setPressed(null)}>
      {items.map((child, i) => (
        <Animated.View
          key={i}
          {...({dataSet: {elasticIndex: i}} as object)}
          onTouchStart={() => setPressed(i)}
          style={{
            transform: [
              {translateX: nudgeFor(values[i])},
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
  const ref = React.useRef<any>(null);
  useWebPress(ref, () => setOn(true), () => setOn(false));
  return (
    <View
      ref={ref}
      onTouchStart={() => setOn(true)}
      onTouchEnd={() => setOn(false)}
      onTouchCancel={() => setOn(false)}
      style={[{transform: [{scale: on && !reduced ? 0.93 : 1}]}, style]}>
      {children}
    </View>
  );
}
