import React, {useLayoutEffect, useRef, useState} from 'react';
import {View, StyleSheet, Platform} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {stateLayerOpacity, showsFocusRing, createModality, pickRingColor, compositeOver} from './stateLayer-core.js';

/* Last input modality, tracked once for the page (capture phase, so it is set before the focus event it explains).
   react-native-web reports `focused` for mouse focus as well; the layer shows focus only after keyboard input,
   which is what `:focus-visible` does. Native has no document, and no focus layer. */
const modality = createModality();
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const opts = {capture: true, passive: true};
  document.addEventListener('keydown', (e) => modality.keyDown(e), opts);
  for (const type of ['pointerdown', 'mousedown', 'touchstart']) document.addEventListener(type, () => modality.pointerDown(), opts);
}

/* One indicator only: while the ring is drawn the browser's own outline on the focused host is off. The rule is keyed to the
   ring being in the DOM, so a host whose ring is not rendered keeps the browser outline. */
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('md-focus-ring-css')) {
  const el = document.createElement('style');
  el.id = 'md-focus-ring-css';
  el.textContent = ':focus-visible:has([data-focus-ring]){outline:none !important}';
  document.head.appendChild(el);
}

const RING_WIDTH = 3;
const RING_OFFSET = 2;

/** Walks up from `el`: does any ancestor clip the ring's outer box (overflow other than visible and the box leaves its rect)? */
function isClipped(el, grow) {
  const box = el.getBoundingClientRect();
  for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
    const r = n.getBoundingClientRect();
    if (box.left - grow < r.left - 0.5 || box.top - grow < r.top - 0.5 || box.right + grow > r.right + 0.5 || box.bottom + grow > r.bottom + 0.5) return true;
  }
  return false;
}

/** What the ring is read against: outward it is the surface around the host, inset it is the host's own fill. */
function backdropOf(start) {
  const chain = [];
  for (let n = start; n; n = n.parentElement) chain.push(getComputedStyle(n).backgroundColor);
  return chain.reduceRight((under, c) => compositeOver(c, under), [255, 255, 255, 1]);
}

/**
 * The M3 keyboard focus ring: 3dp, `secondary`, drawn 2dp OUTSIDE the focused box (so its backdrop is the surrounding
 * surface, not the host's fill). Where an ancestor would clip it, it falls back to an inset ring on the host's own fill.
 * The colour is `secondary` when that reaches 3:1 on the backdrop, else the first theme role that does.
 */
function FocusRing({colors, radius}) {
  const ref = useRef(null);
  const [look, setLook] = useState({inset: false, color: colors.secondary});
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el && el.parentElement;
    if (!host) return;
    const inset = isClipped(host, RING_OFFSET + RING_WIDTH);
    const color = pickRingColor(backdropOf(inset ? host : host.parentElement), colors);
    setLook((l) => (l.inset === inset && l.color === color ? l : {inset, color}));
  }, [colors]);
  const out = look.inset ? 0 : -(RING_OFFSET + RING_WIDTH);
  return (
    <View
      ref={ref}
      pointerEvents="none"
      {...{dataSet: {focusRing: look.inset ? 'inset' : 'outer'}}}
      style={{position: 'absolute', top: out, left: out, right: out, bottom: out, borderWidth: RING_WIDTH, borderColor: look.color,
        borderRadius: look.inset ? radius : radius + RING_OFFSET + RING_WIDTH}}
    />
  );
}

/**
 * The M3 state layer, as an overlay View.
 *
 * On the web this is a `::before` tinting the container at 8% on hover and 10% on press. React
 * Native has no pseudo-elements, so it has to be a real absolutely-positioned sibling — which is
 * why every interactive component in this library renders this layer as a sibling of its content,
 * absolutely filled, with `pointerEvents: 'none'` so it never eats the press it is reporting.
 *
 * Because the layer carries its own `radius`, the host does NOT need `overflow: 'hidden'` to clip it
 * — which matters, because on iOS `overflow: 'hidden'` and `shadow*` on the same View cancel out and
 * the elevation disappears.
 *
 * Not exported as a design-system component (it is machinery, not a primitive), just shared.
 *
 * Typed here, in JSDoc, so TypeScript callers see the real contract: every prop is optional — the
 * hosts pass no `style`, and `hovered`/`focused` are undefined off the web.
 *
 * @param {{color?: string, pressed?: boolean, hovered?: boolean | undefined, focused?: boolean | undefined, radius?: number,
 *   style?: import('react-native').StyleProp<import('react-native').ViewStyle>}} props
 */
export function StateLayer({color, pressed, hovered, focused, radius = 0, style}) {
  const {colors, state} = useTheme();
  const mode = {isWeb: Platform.OS === 'web', keyboard: modality.keyboard};
  const opacity = stateLayerOpacity(state, {pressed, hovered, focused}, mode);
  /* The 0.10 layer alone is about 1.1:1 against its surroundings: the keyboard cue is the ring (see FocusRing). */
  const ring = showsFocusRing({focused, pressed}, mode);
  if (!opacity && !ring) return null;
  const layer = opacity ? (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        /* `radius`, not 'inherit'. React Native takes numbers for borderRadius and has no CSS
           keyword support — 'inherit' is silently ignored on device, which would leave a square
           overlay sitting on top of every rounded button. The caller passes its own radius. */
        {backgroundColor: color || colors.onSurface, opacity, borderRadius: radius},
        style,
      ]}
    />
  ) : null;
  if (!ring) return layer;
  return (
    <>
      {layer}
      <FocusRing colors={colors} radius={radius} />
    </>
  );
}
