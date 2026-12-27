import React from 'react';
import {View, StyleSheet, Platform} from '../rn';
import type {StyleProp, ViewStyle} from 'react-native';
import {webProps} from '../webStyle';
import {StateLayer} from './StateLayer';

/**
 * The keyboard focus ring of a modal surface that holds focus itself (#338). A dialog or sheet with no controls is
 * focused as a container on open, and the browser would draw its own blue outline around it. Render this as the last
 * child of the surface: it watches the element it sits in. Web only: a device focuses no dialog surface.
 *
 * The ring is `StateLayer`'s, with a transparent layer: the surface is not a control, so it takes no focus tint. The
 * clipping box makes `StateLayer` choose its inset ring, whose colour is checked against the surface's own fill.
 * Outside the edge the backdrop is the page under a translucent scrim, which `StateLayer` cannot see, and the sheets
 * touch the window edge. `corners` is for a sheet whose corners there are square (see `StateLayer`).
 */
export function ModalFocusRing({radius, corners}: {radius: number; corners?: StyleProp<ViewStyle>}) {
  const box = React.useRef<any>(null);
  const [focused, setFocused] = React.useState(false);
  const [, inputChanged] = React.useReducer((n: number) => n + 1, 0);
  React.useLayoutEffect(() => {
    const surface: HTMLElement | null | undefined = box.current?.parentElement;
    if (!surface) return undefined;
    /* `focus` and `blur` do not bubble: a control inside the surface never reaches these. */
    const sync = () => setFocused(document.activeElement === surface);
    sync();
    surface.addEventListener('focus', sync);
    surface.addEventListener('blur', sync);
    return () => {
      surface.removeEventListener('focus', sync);
      surface.removeEventListener('blur', sync);
    };
  }, []);
  /* StateLayer reads the input modality when it renders. A press or a key on the focused surface changes the modality
     without moving focus, so render again. */
  React.useEffect(() => {
    if (!focused || typeof document === 'undefined') return undefined;
    const opts = {capture: true, passive: true};
    const types = ['keydown', 'pointerdown', 'mousedown', 'touchstart'];
    for (const t of types) document.addEventListener(t, inputChanged, opts);
    return () => {
      for (const t of types) document.removeEventListener(t, inputChanged, opts);
    };
  }, [focused]);
  /* The browser outline goes only while the themed ring is really there. */
  React.useLayoutEffect(() => {
    const surface: HTMLElement | null | undefined = box.current?.parentElement;
    if (!surface || !box.current.querySelector('[data-focus-ring]')) return undefined;
    const before = surface.style.outlineStyle;
    surface.style.outlineStyle = 'none';
    return () => {
      surface.style.outlineStyle = before;
    };
  });
  if (Platform.OS !== 'web') return null;
  return (
    <View ref={box} pointerEvents="none" {...webProps({dataSet: {surfaceRing: 'true'}})} style={[StyleSheet.absoluteFill, styles.box]}>
      <StateLayer color="transparent" focused={focused} radius={radius} corners={corners} />
    </View>
  );
}

const styles = StyleSheet.create({box: {overflow: 'hidden'}});
