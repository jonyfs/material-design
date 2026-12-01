import React, {useLayoutEffect, useRef, useState} from 'react';
import {View, StyleSheet, Platform} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {stateLayerOpacity, showsFocusRing, createModality, pickRingColor, compositeOver, parseColor} from './stateLayer-core.js';

/* Last input modality, tracked once for the page (capture phase, so it is set before the focus event it explains).
   react-native-web reports `focused` for mouse focus as well; the layer shows focus only after keyboard input,
   which is what `:focus-visible` does. Native has no document, and no focus layer. */
const modality = createModality();
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const opts = {capture: true, passive: true};
  document.addEventListener('keydown', (e) => modality.keyDown(e), opts);
  for (const type of ['pointerdown', 'mousedown', 'touchstart']) document.addEventListener(type, () => modality.pointerDown(), opts);
}

/* One indicator only, and never zero: the browser's own outline on the focused host is switched off only once the ring is KNOWN
   visible ('outer-visible', or 'inset' inside an unclipped host). While the ring is 'pending' or 'unknown' the outline stays on. */
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('md-focus-ring-css')) {
  const el = document.createElement('style');
  el.id = 'md-focus-ring-css';
  el.textContent = ':focus-visible:has([data-focus-ring="outer-visible"], [data-focus-ring="inset"]){outline:none !important}';
  document.head.appendChild(el);
}

const RING_WIDTH = 3;
const RING_OFFSET = 2;
const RING_EXTENT = RING_WIDTH + RING_OFFSET;

/**
 * Is the box `box` (viewport coordinates) cut by an ancestor of `from`? Decided by geometry: every ancestor that can clip
 * (overflow, clip-path, contain paint/content/strict, content-visibility) must hold the whole box. A non-none clip-path
 * cannot be evaluated, so it counts as clipping its border box.
 */
function isClipped(from, box) {
  for (let n = from; n && n !== document.documentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    const clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.clipPath !== 'none'
      || /paint|content|strict/.test(cs.contain) || (cs.contentVisibility && cs.contentVisibility !== 'visible');
    if (!clips) continue;
    const r = n.getBoundingClientRect();
    if (box.left < r.left - 0.5 || box.top < r.top - 0.5 || box.right > r.right + 0.5 || box.bottom > r.bottom + 0.5) return true;
  }
  return false;
}

/** What the ring is read against: outward it is the surface around the host, inset it is the host's own fill. `known` is false over an image or gradient. */
function backdropOf(start) {
  const chain = [];
  let known = true;
  for (let n = start; n; n = n.parentElement) {
    const cs = getComputedStyle(n);
    chain.push(cs.backgroundColor);
    /* A background-image above the first opaque colour is a surface this cannot sample. */
    if (cs.backgroundImage !== 'none') known = false;
    if (parseColor(cs.backgroundColor)[3] === 1) break;
  }
  return {color: chain.reduceRight((under, c) => compositeOver(c, under), [255, 255, 255, 1]), known};
}

/**
 * The M3 keyboard focus ring: 3dp, `secondary`, drawn 2dp OUTSIDE the focused box (so its backdrop is the surrounding
 * surface, not the host's fill). It is re-evaluated every time it shows (this component mounts on each keyboard focus) and on resize:
 * where an ancestor would clip the outward ring it falls back to an inset ring on the host's own fill; where it cannot be proved
 * visible (still measuring, or over an image) the browser outline stays on. The colour is `secondary` when that reaches 3:1 on the
 * backdrop, else the first theme role that does. The focused host is raised above its siblings so a neighbour never paints over the ring.
 */
function FocusRing({colors, radius}) {
  const ref = useRef(null);
  const [look, setLook] = useState({mode: 'pending', color: colors.secondary, border: [0, 0, 0, 0]});
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el && el.parentElement;
    if (!host) return undefined;
    const prevZ = host.style.zIndex;
    host.style.zIndex = '1';
    const measure = () => {
      const hs = getComputedStyle(host);
      const border = [hs.borderTopWidth, hs.borderRightWidth, hs.borderBottomWidth, hs.borderLeftWidth].map(parseFloat);
      const r = host.getBoundingClientRect();
      const outer = {left: r.left - RING_EXTENT, top: r.top - RING_EXTENT, right: r.right + RING_EXTENT, bottom: r.bottom + RING_EXTENT};
      let mode;
      let back;
      if (!isClipped(host, outer)) {
        mode = 'outer-visible';
        back = backdropOf(host.parentElement);
      } else {
        back = backdropOf(host);
        /* Inset is only a known indicator when the host itself is whole inside every clipping ancestor. */
        mode = isClipped(host, r) ? 'unknown' : 'inset';
      }
      if (!back.known) mode = 'unknown';
      const color = pickRingColor(back.color, colors);
      setLook((l) => (l.mode === mode && l.color === color && l.border.every((v, i) => v === border[i]) ? l : {mode, color, border}));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => { window.removeEventListener('resize', measure); host.style.zIndex = prevZ; };
  }, [colors]);
  const inset = look.mode === 'inset';
  /* Absolute offsets are measured from the host's padding box, so a bordered host (outlined button) adds its border width. */
  const [bt, br, bb, bl] = look.border;
  const e = RING_EXTENT;
  const pos = inset ? {top: 0, right: 0, bottom: 0, left: 0} : {top: -(e + bt), right: -(e + br), bottom: -(e + bb), left: -(e + bl)};
  return (
    <View
      ref={ref}
      pointerEvents="none"
      {...{dataSet: {focusRing: look.mode}}}
      style={{position: 'absolute', ...pos, borderWidth: RING_WIDTH, borderColor: look.color, borderRadius: inset ? radius : radius + e}}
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
