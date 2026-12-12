import React, {useLayoutEffect, useRef, useState} from 'react';
import {View, StyleSheet, Platform} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {stateLayerOpacity, showsFocusRing, createModality, pickRingColor, compositeOver, parseColor, ringFitsInClip, isTranslationOnly, clipRadius, clipsByMaskOrRect} from './stateLayer-core.js';

/* Last input modality, tracked once for the page (capture phase, so it is set before the focus event it explains).
   react-native-web reports `focused` for mouse focus as well; the layer shows focus only after keyboard input,
   which is what `:focus-visible` does. Native has no document, and no focus layer. */
const modality = createModality();
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const opts = {capture: true, passive: true};
  document.addEventListener('keydown', (e) => modality.keyDown(e), opts);
  for (const type of ['pointerdown', 'mousedown', 'touchstart']) document.addEventListener(type, () => modality.pointerDown(), opts);
}

/* One indicator when the ring is known visible, two rather than zero otherwise: the browser's own outline on the focused host is
   switched off ONLY for 'outer-visible'. 'pending', 'inset' and 'unknown' keep it. */
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('md-focus-ring-css')) {
  const el = document.createElement('style');
  el.id = 'md-focus-ring-css';
  el.textContent = ':focus-visible:has([data-focus-ring="outer-visible"]){outline:none !important}';
  document.head.appendChild(el);
}

const RING_WIDTH = 3;
const RING_OFFSET = 2;
const RING_EXTENT = RING_WIDTH + RING_OFFSET;
/* When the focused day has a selected day directly above or below it, the ring hugs the day (offset 0) and a 1dp surface band follows it, so the
   ring never touches that day's fill: the gap is 4dp between day shapes, and 3dp of ring plus 1dp of band fill it exactly. */
const GAP_WIDTH = 1;

/**
 * Conservative on purpose. The outward ring is trusted only when nothing between the host and the root could clip or distort it:
 * every ancestor (and the host) has clip-path none, contain none, content-visibility visible, no transform beyond a pure translation
 * (react-native-web's ScrollView is `translateZ(0)`, the identity), no scale, rotate or zoom,
 * the host's drawn size equals its layout size (no scaled ancestor), and the ring lies inside the viewport. Anything else, even
 * where the ring would happen to fit, is `risky`: no geometry is attempted for those.
 * A `mask-image` and the legacy `clip` (absolutely positioned) are risky too. A percentage or elliptical corner radius on a clip is risky: it is
 * not one number of pixels.
 * Overflow is the one clip judged by geometry: it cuts at the ancestor's padding box, so an ancestor (the AppShell root, a Card, a
 * scroll container) whose padding box holds the ring's whole outer box, corner arcs included, does not demote the host.
 */
function isRisky(host) {
  const r = host.getBoundingClientRect();
  /* The ring's outer box: the host's border box grown by the ring extent on every side. */
  const ring = {left: r.left - RING_EXTENT, top: r.top - RING_EXTENT, right: r.right + RING_EXTENT, bottom: r.bottom + RING_EXTENT};
  for (let n = host; n && n !== document.documentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.clipPath !== 'none' || cs.contain !== 'none'
      || (cs.contentVisibility && cs.contentVisibility !== 'visible') || !isTranslationOnly(cs.transform)
      || clipsByMaskOrRect(cs)
      || (cs.scale && cs.scale !== 'none') || (cs.rotate && cs.rotate !== 'none') || (cs.zoom && cs.zoom !== '1')) return true;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
      /* overflow (hidden, clip, auto, scroll) cuts at the PADDING box: an ancestor whose padding box holds the whole ring cuts nothing,
         however far or near it is. The host itself is part of the walk: its own overflow clips the ring (a child of the host), and the ring
         never fits its own padding box. A scrollable ancestor is judged by its visible area at focus, like any other clip. */
      const b = n.getBoundingClientRect();
      const pad = {left: b.left + n.clientLeft, top: b.top + n.clientTop, right: b.left + n.clientLeft + n.clientWidth, bottom: b.top + n.clientTop + n.clientHeight};
      /* A percentage or elliptical radius is not one number of pixels: risky, not guessed. */
      const radius = clipRadius([cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius]);
      if (radius === null || !ringFitsInClip(ring, pad, radius)) return true;
    }
  }
  if (host.offsetWidth && Math.abs(r.width / host.offsetWidth - 1) > 0.01) return true;
  if (host.offsetHeight && Math.abs(r.height / host.offsetHeight - 1) > 0.01) return true;
  return r.left - RING_EXTENT < 0 || r.top - RING_EXTENT < 0 || r.right + RING_EXTENT > window.innerWidth || r.bottom + RING_EXTENT > window.innerHeight;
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
 * surface, not the host's fill). It is decided each time it shows (this component mounts on each keyboard focus) and again on
 * window resize and on scroll of the window or of any scrollable ancestor while it is shown (passive listeners, removed on blur).
 * While shown the host carries an inline `z-index: 1` so a neighbour never paints over the ring. A consumer overlay that overlaps a
 * focused host and sits at `z-index: auto` is therefore covered by the host; give such an overlay a z-index of 1 or more.
 * Outward only where `isRisky` finds nothing that could clip or distort it; otherwise an inset ring on the host's own fill, with the
 * browser outline kept as well. The colour is `secondary` when that reaches 3:1 on the backdrop, else the first theme role that does.
 * The focused host is raised above its siblings so a neighbour never paints over the ring.
 */
function FocusRing({colors, radius, gap = false}) {
  const ref = useRef(null);
  const [look, setLook] = useState({mode: 'pending', color: colors.secondary, border: [0, 0, 0, 0], surface: colors.surface});
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el && el.parentElement;
    if (!host) return undefined;
    const prevZ = host.style.zIndex;
    host.style.zIndex = '1';
    const measure = () => {
      const hs = getComputedStyle(host);
      const border = [hs.borderTopWidth, hs.borderRightWidth, hs.borderBottomWidth, hs.borderLeftWidth].map(parseFloat);
      const risky = isRisky(host);
      const back = backdropOf(risky ? host : host.parentElement);
      const mode = risky ? 'inset' : back.known ? 'outer-visible' : 'unknown';
      const color = pickRingColor(back.color, colors);
      const surface = `rgb(${back.color[0]}, ${back.color[1]}, ${back.color[2]})`;
      setLook((l) => (l.mode === mode && l.color === color && l.surface === surface && l.border.every((v, i) => v === border[i]) ? l : {mode, color, border, surface}));
    };
    measure();
    /* The decision is taken again while focused when the viewport or a scrollable ancestor moves: scrolling can push the host under the clip
       edge of the container, which the browser outline then has to cover. The listeners live exactly as long as the ring (it mounts on keyboard
       focus and unmounts on blur), are passive, and are removed here. `scroll` does not bubble, so each scrollable ancestor gets its own. */
    const scrollers = [];
    for (let n = host.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll|overlay)/.test(cs.overflowX + cs.overflowY)) scrollers.push(n);
    }
    scrollers.push(window);
    const opts = {passive: true};
    window.addEventListener('resize', measure);
    for (const t of scrollers) t.addEventListener('scroll', measure, opts);
    return () => {
      window.removeEventListener('resize', measure);
      for (const t of scrollers) t.removeEventListener('scroll', measure, opts);
      host.style.zIndex = prevZ;
    };
  }, [colors]);
  const inset = look.mode === 'inset';
  /* Absolute offsets are measured from the host's padding box, so a bordered host (outlined button) adds its border width. */
  const [bt, br, bb, bl] = look.border;
  /* The surface band only where the ring is outward and a selected neighbour asks for it; otherwise the ring is where it always was. */
  const band = gap && look.mode === 'outer-visible';
  const e = band ? RING_WIDTH : RING_EXTENT;
  const pos = (o) => inset ? {top: 0, right: 0, bottom: 0, left: 0} : {top: -(o + bt), right: -(o + br), bottom: -(o + bb), left: -(o + bl)};
  return (
    <>
      {band ? (
        <View
          pointerEvents="none"
          {...{dataSet: {focusGap: look.surface}}}
          style={{position: 'absolute', ...pos(e + GAP_WIDTH), borderWidth: GAP_WIDTH, borderColor: look.surface, borderRadius: radius + e + GAP_WIDTH}}
        />
      ) : null}
      <View
        ref={ref}
        pointerEvents="none"
        {...{dataSet: {focusRing: look.mode}}}
        style={{position: 'absolute', ...pos(e), borderWidth: RING_WIDTH, borderColor: look.color, borderRadius: inset ? radius : radius + e}}
      />
    </>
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
 * @param {{color?: string, pressed?: boolean, hovered?: boolean | undefined, focused?: boolean | undefined, radius?: number, ringGap?: boolean,
 *   style?: import('react-native').StyleProp<import('react-native').ViewStyle>}} props
 */
export function StateLayer({color, pressed, hovered, focused, radius = 0, style, ringGap = false}) {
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
      <FocusRing colors={colors} radius={radius} gap={ringGap} />
    </>
  );
}
