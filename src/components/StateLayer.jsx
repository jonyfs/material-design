import React, {useLayoutEffect, useRef, useState} from 'react';
import {View, Animated, StyleSheet, Platform} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {stateLayerOpacity, showsFocusRing, createModality, pickRingColor, pickRingColorAcross, ringBackdrops, cornerStyle, compositeOver, parseColor, ringFitsInClip, nativeRingColor, isTranslationOnly, clipRadii, clipsByMaskOrRect} from './stateLayer-core.js';

/* Last input modality, tracked once for the page (capture phase, so it is set before the focus event it explains).
   react-native-web reports `focused` for mouse focus as well; the layer shows focus only after keyboard input,
   which is what `:focus-visible` does. Native has no document and needs none: see `rnPressable.tsx`. */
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
/* On device the inset ring stands this far inside its host. */
const NATIVE_INSET = 2;
/* When the focused day has a selected day directly above or below it, the ring hugs the day (offset 0) and a 1dp surface band follows it, so the
   ring never touches that day's fill: the gap is 4dp between day shapes, and 3dp of ring plus 1dp of band fill it exactly. */
const GAP_WIDTH = 1;

const radiiOf = (cs) => clipRadii([cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]);

/** `radius` plus `by` (never below 0), for a number and for an Animated node alike. A percentage string stays as it is. */
const plus = (by) => (r) => (typeof r === 'number' ? Math.max(0, r + by) : typeof r === 'object' ? Animated.add(r, by) : r);

/**
 * An Animated.View only when a radius in `radii` is an Animated node: a number renders the plain View it always did.
 * It picks between two elements, not between two components held in a variable, which React Compiler lint rejects.
 * The other props, `ref` among them (React 19), go to the view.
 */
function Box({radii, ...props}) {
  return Object.values(radii).some((r) => typeof r === 'object') ? <Animated.View {...props} /> : <View {...props} />;
}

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
      const radius = radiiOf(cs);
      if (radius === null || !ringFitsInClip(ring, pad, radius)) return true;
    }
  }
  if (host.offsetWidth && Math.abs(r.width / host.offsetWidth - 1) > 0.01) return true;
  if (host.offsetHeight && Math.abs(r.height / host.offsetHeight - 1) > 0.01) return true;
  return r.left - RING_EXTENT < 0 || r.top - RING_EXTENT < 0 || r.right + RING_EXTENT > window.innerWidth || r.bottom + RING_EXTENT > window.innerHeight;
}

/** What an inset ring is read against: the host's own fill, over its ancestors as far as the first opaque one. */
function fillOf(host) {
  const chain = [];
  for (let n = host; n; n = n.parentElement) {
    const {backgroundColor} = getComputedStyle(n);
    chain.push(backgroundColor);
    if (parseColor(backgroundColor)[3] === 1) break;
  }
  return chain.reduceRight((under, c) => compositeOver(c, under), [255, 255, 255, 1]);
}

/** What the outward ring `el` around `host` is read against (see `ringBackdrops`). */
function around(host, el) {
  const layers = [];
  for (let n = host.parentElement; n; n = n.parentElement) {
    const cs = getComputedStyle(n);
    const image = cs.backgroundImage !== 'none';
    if (!image && parseColor(cs.backgroundColor)[3] === 0) continue;
    /* The browser paints the background of <html> or <body> over the whole canvas, past the element's own box. */
    const canvas = n === document.body || n === document.documentElement;
    layers.push({box: canvas ? null : n.getBoundingClientRect(), radii: radiiOf(cs) ?? [0, 0, 0, 0], color: cs.backgroundColor, image});
  }
  const r = host.getBoundingClientRect();
  const box = {left: r.left - RING_EXTENT, top: r.top - RING_EXTENT, right: r.right + RING_EXTENT, bottom: r.bottom + RING_EXTENT};
  return ringBackdrops({box, radii: radiiOf(getComputedStyle(el)) ?? [0, 0, 0, 0]}, layers);
}

/**
 * The M3 keyboard focus ring: 3dp, `secondary`, drawn 2dp OUTSIDE the focused box (so its backdrop is the surrounding
 * surface, not the host's fill). It is decided each time it shows (this component mounts on each keyboard focus) and again, while it is
 * shown, when the window resizes, when the window or any ancestor scrolls, and when the host or an ancestor is restyled (a sheet
 * that slides in under the focused control). Everything it listens to goes on blur.
 * While shown the host carries an inline `z-index: 1` so a neighbour never paints over the ring. A consumer overlay that overlaps a
 * focused host and sits at `z-index: auto` is therefore covered by the host; give such an overlay a z-index of 1 or more.
 * Outward only where `isRisky` finds nothing that could clip or distort it; otherwise an inset ring on the host's own fill, with the
 * browser outline kept as well. The colour is `secondary` when that reaches 3:1 on everything the ring lies on, else the first theme role
 * that does. Where no role does (the ring leaves a dark bar for a light page) the ring goes inset too, on the host's own fill.
 * The focused host is raised above its siblings so a neighbour never paints over the ring.
 */
function FocusRing({colors, radius, corners, gap = false}) {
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
      const backs = isRisky(host) ? null : around(host, el);
      const across = backs && pickRingColorAcross(backs.map((b) => b.color), colors);
      const mode = !across ? 'inset' : backs.every((b) => b.known) ? 'outer-visible' : 'unknown';
      const fill = across ? backs[0].color : fillOf(host);
      const color = across || pickRingColor(fill, colors);
      const surface = `rgb(${fill[0]}, ${fill[1]}, ${fill[2]})`;
      setLook((l) => (l.mode === mode && l.color === color && l.surface === surface && l.border.every((v, i) => v === border[i]) ? l : {mode, color, border, surface}));
    };
    measure();
    /* An entrance (a sheet sliding in) moves the host with a style on itself or an ancestor: `Animated` writes it inline on every frame, and a
       CSS transition or animation reports its end. Observing costs nothing while nothing moves; one measure a frame while something does. */
    let frame = 0;
    const later = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    const restyled = new MutationObserver(later);
    const styles = {attributes: true, attributeFilter: ['style', 'class']};
    restyled.observe(host, styles);
    for (let n = host.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      restyled.observe(n, styles);
    }
    /* Scrolling can push the host under the clip edge of a container, which the browser outline then has to cover. `scroll` does not
       bubble, so it is heard in the capture phase: from any ancestor, one a script scrolls (`overflow: hidden`) or one that only became
       scrollable after focus. The listeners live exactly as long as the ring (it mounts on keyboard focus and unmounts on blur). */
    /* A shadow root's scrolls never leave it, and an iframe or popup has its own window: listen on each. */
    const hosts = [host];
    const targets = [host.ownerDocument.defaultView || window];
    /* A shadow root is a document fragment (11). The document itself answers `host` for an element named so. */
    for (let root = host.getRootNode(); root.nodeType === 11 && root.host; root = root.host.getRootNode()) {
      hosts.push(root.host);
      targets.push(root);
    }
    const scrolled = (e) => { if (e.target === host.ownerDocument || hosts.some((h) => e.target.contains?.(h))) later(); };
    const opts = {passive: true};
    const captured = {capture: true, passive: true};
    window.addEventListener('resize', measure);
    const ends = ['transitionend', 'animationend'];
    for (const t of ends) document.addEventListener(t, later, opts);
    for (const t of targets) t.addEventListener('scroll', scrolled, captured);
    return () => {
      cancelAnimationFrame(frame);
      restyled.disconnect();
      window.removeEventListener('resize', measure);
      for (const t of ends) document.removeEventListener(t, later);
      for (const t of targets) t.removeEventListener('scroll', scrolled, captured);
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
  const ringCorners = cornerStyle(radius, corners, inset ? undefined : plus(e));
  const bandCorners = cornerStyle(radius, corners, plus(e + GAP_WIDTH));
  return (
    <>
      {band ? (
        <Box
          radii={bandCorners}
          pointerEvents="none"
          {...{dataSet: {focusGap: look.surface}}}
          style={{position: 'absolute', ...pos(e + GAP_WIDTH), borderWidth: GAP_WIDTH, borderColor: look.surface, ...bandCorners}}
        />
      ) : null}
      <Box
        radii={ringCorners}
        ref={ref}
        pointerEvents="none"
        {...{dataSet: {focusRing: look.mode}}}
        style={{position: 'absolute', ...pos(e), borderWidth: RING_WIDTH, borderColor: look.color, ...ringCorners}}
      />
    </>
  );
}

/**
 * The keyboard focus ring on device: 3dp, 2dp inside the host, so no ancestor can clip it, in the host's content colour
 * (see `nativeRingColor`). `outward` is for a host too small or too thin to hold a ring, such as a slider handle: then it
 * is the web's ring, `secondary` and 2dp outside. A number is that host's border width: absolute children are placed
 * inside a border, so the ring has to step over it.
 *
 * @param {{color?: string | undefined, secondary: string, radius: number | import('react-native').Animated.Value | import('react-native').Animated.AnimatedInterpolation<number>,
 *   corners?: import('react-native').ViewStyle | undefined, outward?: boolean | number | undefined}} props
 */
export function NativeFocusRing({color, secondary, radius, corners, outward = false}) {
  const [small, setSmall] = useState(false);
  if (outward !== false) {
    const by = -(RING_EXTENT + (typeof outward === 'number' ? outward : 0));
    const shape = cornerStyle(radius, corners, plus(RING_EXTENT));
    return (
      <Box
        radii={shape}
        pointerEvents="none"
        testID="native-focus-ring"
        style={{position: 'absolute', top: by, right: by, bottom: by, left: by, borderWidth: RING_WIDTH, borderColor: secondary, ...shape}}
      />
    );
  }
  /* The host's fill shows on both sides of the ring, or a ring in the content colour merges with the page around a filled
     host. A host under 32dp has no room for that and takes the ring at its edge. */
  const inset = small ? 0 : NATIVE_INSET;
  const shape = cornerStyle(radius, corners, plus(-inset));
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setSmall(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height) < 32)}>
      <Box
        radii={shape}
        testID="native-focus-ring"
        style={{position: 'absolute', top: inset, right: inset, bottom: inset, left: inset, borderWidth: RING_WIDTH, borderColor: nativeRingColor(color, secondary), ...shape}}
      />
    </View>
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
 * `radius` is a number, or an Animated value or interpolation when the host's own radius animates; the layer and the ring then follow it
 * without a render. An animated radius runs on the JS driver: a layout style cannot be on the native one.
 *
 * `corners` is for a host whose corners are not all alike (a split button's halves, a sheet against the window edge): pass the style that
 * sets them, for example `corners={{borderTopEndRadius: 8, borderBottomEndRadius: 8}}` or the host's whole `style`. Any corner radius in
 * it wins over `radius`, as it does on the host, and everything else in it is ignored.
 *
 * `tint` paints the layer in another colour than `color` without changing the ring's.
 *
 * `ringOutward` is for a host too small or thin for an inset ring on device (a slider handle). The web decides that by
 * measuring, and ignores it. Pass the host's border width where it has one.
 *
 * Not exported as a design-system component (it is machinery, not a primitive), just shared.
 *
 * Typed here, in JSDoc, so TypeScript callers see the real contract: every prop is optional — the
 * hosts pass no `style`, and `hovered` is undefined off the web.
 *
 * @param {{color?: string, tint?: string | undefined, pressed?: boolean, hovered?: boolean | undefined, focused?: boolean | undefined, ringGap?: boolean, ringOutward?: boolean | number,
 *   radius?: number | import('react-native').Animated.Value | import('react-native').Animated.AnimatedInterpolation<number>,
 *   corners?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 *   style?: import('react-native').StyleProp<import('react-native').ViewStyle>}} props
 */
export function StateLayer({color, tint, pressed, hovered, focused, radius = 0, corners, style, ringGap = false, ringOutward = false}) {
  const {colors, state} = useTheme();
  const mode = {isWeb: Platform.OS === 'web', keyboard: modality.keyboard};
  const opacity = stateLayerOpacity(state, {pressed, hovered, focused}, mode);
  /* The 0.10 layer alone is about 1.1:1 against its surroundings: the keyboard cue is the ring (see FocusRing). */
  const ring = showsFocusRing({focused, pressed}, mode);
  if (!opacity && !ring) return null;
  /* Corners in `style` shape the layer, so the ring follows them too. */
  const uneven = corners || style ? StyleSheet.flatten([style, corners]) : undefined;
  const shape = cornerStyle(radius, uneven);
  const layer = opacity ? (
    <Box
      radii={shape}
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        /* `radius`, not 'inherit'. React Native takes numbers for borderRadius and has no CSS
           keyword support — 'inherit' is silently ignored on device, which would leave a square
           overlay sitting on top of every rounded button. The caller passes its own radius. */
        {backgroundColor: tint || color || colors.onSurface, opacity, ...shape},
        style,
      ]}
    />
  ) : null;
  if (!ring) return layer;
  return (
    <>
      {layer}
      {mode.isWeb
        ? <FocusRing colors={colors} radius={radius} corners={uneven} gap={ringGap} />
        : <NativeFocusRing color={color} secondary={colors.secondary} radius={radius} corners={uneven} outward={ringOutward} />}
    </>
  );
}
