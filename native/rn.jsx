/**
 * The React Native seam.
 *
 * Every component in this library imports its primitives from HERE, not from 'react-native'. That is
 * not a stylistic preference — it is the one thing that makes the port possible in this project. The
 * in-browser bundler that renders the Design System cards cannot resolve npm packages, and an
 * unresolved import is not an error you see: the identifier is simply `undefined` at render time and
 * the component silently produces nothing. A relative import resolves; a bare `react-native` does not.
 *
 * So this file has one job: hand back real RN primitives when a real RN runtime is present, and
 * DOM-backed equivalents when the code is running in a browser preview.
 *
 * ── In your app ────────────────────────────────────────────────────────────────
 * Replace this entire file with one line:
 *
 *     export * from 'react-native';
 *
 * Nothing else changes. Every component keeps importing `./rn` (or `../rn`) and gets the genuine
 * primitives. That is the whole point of routing through a seam rather than importing directly.
 *
 * ── What the browser fallback does and does not do ─────────────────────────────
 * The fallback is a PREVIEW shim, not a React Native implementation. It covers what the components
 * in this library actually use: View, Text, Pressable, ScrollView, StyleSheet, Animated (timing,
 * spring, Value, View), Platform, Dimensions, I18nManager. It maps RN's layout defaults onto CSS
 * correctly — `flexDirection: 'column'` by default on View, no text inheritance across View
 * boundaries — so a component that lays out correctly here lays out correctly on device.
 *
 * It does NOT reimplement gesture handling, native modules, FlatList virtualisation, or the
 * accessibility bridge. Do not judge on-device behaviour from the preview; judge layout and colour.
 */

import React from 'react';

/* If a real runtime (or react-native-web) has been put on the global, defer to it entirely. */
const runtime =
  (typeof globalThis !== 'undefined' && (globalThis.ReactNative || globalThis.__ReactNativeWeb)) || null;

/* ---------------------------------------------------------------- StyleSheet */
/**
 * RN's StyleSheet.create returns registered style objects. Returning the input is behaviourally
 * equivalent for every use in this library — RN itself has returned plain objects since 0.56.
 */
const StyleSheetShim = {
  create: (styles) => styles,
  flatten: (style) => {
    if (!style) return {};
    if (Array.isArray(style)) return style.reduce((acc, s) => Object.assign(acc, StyleSheetShim.flatten(s)), {});
    return style;
  },
  absoluteFill: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  absoluteFillObject: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  hairlineWidth: 1,
};

/* RN's `transform` is an ARRAY of single-key operation objects; CSS wants one string. Nothing warns
   about the difference: React drops an array-valued `transform` on the floor, so every transform in
   the library was silently absent in the preview. `ElasticRow` and `ElasticPress` animated nothing at
   all because of it, and the indeterminate progress indicators spun on paper only.

   Order is preserved because transform order is not commutative — scale-then-translate is not
   translate-then-scale. Units follow RN's own reading of each operation: translate and perspective are
   dp, rotate and skew are authored as strings with their own unit, scale is unitless. A value that is
   already a string (`'30deg'`, `'50%'`) is passed through untouched. */
const TRANSFORM_UNITLESS = new Set(['scale', 'scaleX', 'scaleY', 'scaleZ']);
const rnTransform = (list) => list
  .map((op) => {
    if (!op || typeof op !== 'object') return '';
    const [fn, val] = Object.entries(op)[0] || [];
    if (!fn || val === undefined || val === null) return '';
    if (fn === 'matrix') return `${val.length > 6 ? 'matrix3d' : 'matrix'}(${val.join(',')})`;
    if (Array.isArray(val)) return `${fn}(${val.map((n) => (typeof n === 'number' ? `${n}px` : n)).join(',')})`;
    if (typeof val === 'string') return `${fn}(${val})`;
    if (TRANSFORM_UNITLESS.has(fn)) return `${fn}(${val})`;
    if (fn.startsWith('rotate') || fn.startsWith('skew')) return `${fn}(${val}deg)`;
    return `${fn}(${val}px)`;
  })
  .filter(Boolean)
  .join(' ');

/* RN style keys that need translating for the DOM. Everything else passes through, because RN's
   style vocabulary is deliberately a subset of CSS with camelCase keys. */
const toCss = (style) => {
  const s = StyleSheetShim.flatten(style);
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (v === undefined || v === null) continue;
    switch (k) {
      /* RN shadows are five separate props; CSS wants one. Translating rather than dropping is what
         keeps elevation visible in the preview. */
      case 'shadowColor': case 'shadowOffset': case 'shadowOpacity': case 'shadowRadius': case 'elevation':
        break;
      case 'paddingHorizontal': out.paddingLeft = v; out.paddingRight = v; break;
      case 'paddingVertical': out.paddingTop = v; out.paddingBottom = v; break;
      case 'marginHorizontal': out.marginLeft = v; out.marginRight = v; break;
      case 'marginVertical': out.marginTop = v; out.marginBottom = v; break;
      case 'paddingStart': out.paddingInlineStart = v; break;
      case 'paddingEnd': out.paddingInlineEnd = v; break;
      case 'marginStart': out.marginInlineStart = v; break;
      case 'marginEnd': out.marginInlineEnd = v; break;
      /* RN's direction-aware POSITION offsets. Unmapped, `end: 0` reached the DOM as an unknown `end`
         property and was dropped, so anything pinned to the trailing edge collapsed to the leading one
         — and `left`/`right` could not stand in, because those do not flip under RTL. */
      case 'start': out.insetInlineStart = typeof v === 'number' ? v + 'px' : v; break;
      case 'end': out.insetInlineEnd = typeof v === 'number' ? v + 'px' : v; break;
      case 'borderStartWidth': out.borderInlineStartWidth = v; break;
      case 'borderEndWidth': out.borderInlineEndWidth = v; break;
      case 'borderStartStartRadius': out.borderStartStartRadius = v; break;
      /* RN's direction-aware corner names → CSS logical corners. RN says top/bottom then start/end;
         CSS says block-start/end then inline-start/end, so top-start is start-start and bottom-end is
         end-end. Unmapped, SegmentedButton, SplitButton and SideSheet could only round their PHYSICAL
         corners, and in RTL the pill shape sat on the wrong ends of the row. */
      case 'borderTopStartRadius': out.borderStartStartRadius = v; break;
      case 'borderTopEndRadius': out.borderStartEndRadius = v; break;
      case 'borderBottomStartRadius': out.borderEndStartRadius = v; break;
      case 'borderBottomEndRadius': out.borderEndEndRadius = v; break;
      case 'tintColor': out.color = v; break;
      case 'transform': { const t = Array.isArray(v) ? rnTransform(v) : v; if (t) out.transform = t; break; }
      case 'includeFontPadding': case 'textAlignVertical': break;
      default: out[k] = v;
    }
  }
  const {shadowColor, shadowOffset, shadowOpacity, shadowRadius} = s;
  if (shadowColor && shadowOpacity) {
    const dx = shadowOffset?.width ?? 0, dy = shadowOffset?.height ?? 0;
    out.boxShadow = `${dx}px ${dy}px ${shadowRadius ?? 0}px rgba(0,0,0,${shadowOpacity})`;
  }
  /* RN defaults borderStyle to 'solid'; CSS defaults it to 'none'. Without this, every borderWidth +
     borderColor pair in the library renders as no border at all in the preview — outlined buttons,
     outlined cards and outlined icon buttons all vanish while looking correct in the source.

     But the style must go on the SIDES THAT CARRY A WIDTH, not on all four. `borderStyle: 'solid'`
     expands to four `border-<side>-style` declarations, and a side with a style but no authored width
     falls back to CSS's initials — `border-width: medium` (3px) and `border-color: currentColor`. So a
     filled text field, which sets only `borderBottomWidth`, grew three phantom 3px near-black borders
     and read as a boxed field instead of an underlined one. Anything bordering a single side had the
     same bug; fixing it per side fixes the class. A `borderWidth: 0` floor would also work, but only
     if it is emitted before the per-side widths — React writes style objects in insertion order, and
     by this point the per-side widths are already in `out`. */
  if (!out.borderStyle) {
    if (out.borderWidth) out.borderStyle = 'solid';
    else {
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        if (out[`border${side}Width`]) out[`border${side}Style`] = 'solid';
      }
    }
  }
  /* RN's borderWidth is drawn INSIDE the box; CSS adds it outside unless box-sizing says otherwise.
     VIEW_BASE already sets border-box, but a Text with a border would not inherit that. */
  if (out.borderWidth) out.boxSizing = 'border-box';
  /* `lineHeight` is the one property where RN and CSS disagree about what a bare number MEANS, and
     nothing warns about it. RN reads it as dp; CSS reads a unitless line-height as a MULTIPLIER of
     the font size — and React does not append `px` here, because lineHeight is on its unitless
     property list (unlike width and height, which it does convert). So `{fontSize: 24, lineHeight: 24}`
     silently became a 576px line box: 24 × 24. Every ported component sets a numeric lineHeight, so
     the whole library inflated — a 56dp list row measured 600px.

     This is the only property in the RN style vocabulary with that mismatch. The other numbers React
     leaves unitless (opacity, flex, fontWeight, zIndex, aspectRatio, order) are unitless in RN too,
     and everything dp-valued that React does NOT consider unitless — letterSpacing, borderWidth,
     padding — already gets `px` appended correctly. */
  if (typeof out.lineHeight === 'number') out.lineHeight = `${out.lineHeight}px`;
  return out;
};

/* React Native props that have no DOM counterpart. Spreading `...rest` straight onto an element
   passes these through and React logs "does not recognize the X prop on a DOM element" for each one.
   Filtering here rather than at the call site is the point: otherwise every component ported from
   here on reintroduces the same warning, one prop at a time. */
const RN_ONLY_PROPS = new Set([
  'hitSlop', 'onLayout', 'pressRetentionOffset', 'delayLongPress', 'onLongPress',
  'android_ripple', 'android_disableSound', 'unstable_pressDelay', 'touchSoundDisabled',
  'allowFontScaling', 'maxFontSizeMultiplier', 'adjustsFontSizeToFit', 'minimumFontScale',
  'ellipsizeMode', 'lineBreakStrategyIOS', 'textBreakStrategy', 'selectable', 'suppressHighlighting',
  'dataDetectorType', 'accessibilityHint', 'accessibilityValue', 'accessibilityActions',
  'accessibilityLiveRegion', 'accessibilityElementsHidden', 'accessibilityViewIsModal',
  'importantForAccessibility', 'onAccessibilityTap', 'onMagicTap', 'collapsable', 'focusable',
  'needsOffscreenAlphaCompositing', 'renderToHardwareTextureAndroid', 'shouldRasterizeIOS',
  'removeClippedSubviews', 'keyboardShouldPersistTaps', 'scrollEventThrottle', 'bounces',
  'onSubmitEditing', 'onEndEditing', 'onKeyPress', 'onContentSizeChange', 'onSelectionChange',
  'returnKeyType', 'autoCapitalize', 'autoCorrect', 'autoComplete', 'textContentType',
  'clearButtonMode', 'enablesReturnKeyAutomatically', 'blurOnSubmit', 'caretHidden',
  'contextMenuHidden', 'importantForAutofill', 'underlineColorAndroid', 'selectionColor',
  'placeholderTextColor', 'inputAccessoryViewID', 'scrollEnabled',
  'alwaysBounceVertical', 'alwaysBounceHorizontal', 'contentInsetAdjustmentBehavior',
  'nestedScrollEnabled', 'overScrollMode', 'decelerationRate', 'snapToInterval', 'snapToAlignment',
  'scrollEnabled', 'directionalLockEnabled', 'automaticallyAdjustContentInsets', 'contentInset',
  /* The responder system. These are RN's gesture protocol, not DOM events — React logs an unknown
     event handler for each one. The shim IMPLEMENTS them (see useResponder) rather than only hiding
     them, so `PanResponder` works in the preview. */
  'onStartShouldSetResponder', 'onStartShouldSetResponderCapture', 'onMoveShouldSetResponder',
  'onMoveShouldSetResponderCapture', 'onResponderGrant', 'onResponderReject', 'onResponderMove',
  'onResponderRelease', 'onResponderTerminate', 'onResponderTerminationRequest', 'onResponderStart',
  'onResponderEnd', 'onTouchStart', 'onTouchEnd', 'onTouchCancel', 'onTouchMove',
]);

/** Drop the RN-only props so what reaches the DOM is only what the DOM understands. */
const domProps = (rest) => {
  const out = {};
  for (const [k, v] of Object.entries(rest)) if (!RN_ONLY_PROPS.has(k)) out[k] = v;
  /* Translated, like accessibilityValue below. `nativeID` is RN's DOM id — the only way a combobox's
     `aria-controls` / `aria-activedescendant` can point at anything — and `onHoverIn/Out` are RN's
     pointer-hover events. Passed through raw they became an invalid `nativeid` attribute and two unknown
     handlers, so the Autocomplete highlight followed the keyboard and ignored the mouse. */
  if (out.nativeID != null) { out.id = out.nativeID; delete out.nativeID; }
  if (out.onHoverIn) { out.onMouseEnter = out.onHoverIn; delete out.onHoverIn; }
  if (out.onHoverOut) { out.onMouseLeave = out.onHoverOut; delete out.onHoverOut; }
  /* `accessibilityValue` is denylisted above because the DOM has no such attribute — but dropping it
     outright leaves a slider announcing with no value at all. RN's four members map exactly onto
     ARIA's, so translate rather than discard: a denylist entry should mean "not this spelling", not
     "not this information". */
  const av = rest.accessibilityValue;
  if (av) {
    if (av.now != null) out['aria-valuenow'] = av.now;
    if (av.min != null) out['aria-valuemin'] = av.min;
    if (av.max != null) out['aria-valuemax'] = av.max;
    if (av.text != null) out['aria-valuetext'] = av.text;
  }
  /* Same rule for the rest of RN's accessibility vocabulary: these were on the denylist and simply
     vanished, so a Countdown, a Banner or an OTP field announced nothing, and a modal sheet told
     assistive tech nothing about the content behind it. Each has an exact ARIA spelling. */
  const lr = rest.accessibilityLiveRegion;
  if (lr) out['aria-live'] = lr === 'none' ? 'off' : lr;
  if (rest.accessibilityViewIsModal) out['aria-modal'] = true;
  if (rest.accessibilityElementsHidden || rest.importantForAccessibility === 'no-hide-descendants') out['aria-hidden'] = true;
  if (rest.accessibilityHint) out['aria-description'] = rest.accessibilityHint;
  return out;
};

/**
 * RN's `onLayout`, for the DOM.
 *
 * The shim used to destructure `onLayout` and never call it, which is the worst shape a seam gap can
 * take: the prop is accepted, the component believes it will be measured, and nothing ever arrives.
 * Every component that sizes itself from its own box stayed at width 0 — `Slider` rendered an empty
 * track with the handle at the left edge for every value, and its drag math read width 0 too, so
 * fixing the fill with percentages would have left the gesture broken.
 *
 * Fires once after layout and again on every resize, which is what RN does. ResizeObserver is the
 * only way to get the second half; a mount-only measurement goes stale the first time a container
 * changes width.
 *
 * The callback is held in a ref rather than named as a dependency ON PURPOSE. Call sites pass an
 * inline arrow, so its identity changes every render — depending on it would tear down and rebuild the
 * observer on every render, and since firing sets state that causes a render, that is a loop. Same
 * shape as the `Animated.View` subscribe-every-frame defect.
 */
function useLayoutEvent(onLayout, ref) {
  const cb = React.useRef(onLayout);
  cb.current = onLayout;
  React.useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const fire = () => {
      if (typeof cb.current !== 'function') return;
      const r = node.getBoundingClientRect();
      cb.current({nativeEvent: {layout: {x: node.offsetLeft, y: node.offsetTop, width: r.width, height: r.height}}});
    };
    fire();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(fire);
    ro.observe(node);
    return () => ro.disconnect();
  }, [ref]);
}

/** Merge the forwarded ref with the internal one the measurement needs. */
function useMergedRef(forwarded) {
  const inner = React.useRef(null);
  const merged = React.useCallback((node) => {
    inner.current = node;
    if (typeof forwarded === 'function') forwarded(node);
    else if (forwarded) forwarded.current = node;
  }, [forwarded]);
  return [inner, merged];
}

/**
 * RN's responder system, for the DOM — the half of the seam that makes dragging work.
 *
 * `Slider` used to be tap-to-seek only, and its own comment claimed drag worked "under the web shim"
 * when nothing in the shim implemented it: a slider you cannot drag is the most obviously broken
 * control a component library can ship, and the reason given for it — that RN has no drag primitive
 * without a gesture dependency — was simply wrong. `PanResponder` is core React Native.
 *
 * So components use the real API (`PanResponder.create`, `{...panHandlers}`) and this translates it to
 * pointer events. Two details are load-bearing:
 *
 * - Pointer CAPTURE on grant. Once a responder is granted, RN keeps sending it moves even when the
 *   finger leaves the view; without capture the drag dies the moment the pointer crosses the edge,
 *   which is exactly the sloppy feel this is meant to fix.
 * - `touchAction: 'none'` on any node with responder props, or a touch drag scrolls the page instead
 *   of moving the handle.
 *
 * Handlers are read from a ref at event time rather than gating the subscription on their presence,
 * so a component that gains responder props after mount is not silently dead.
 *
 * It also drives RN's `onTouchStart`/`onTouchEnd`/`onTouchCancel`, which are real View props and fire
 * on ancestors regardless of who holds the responder — the only way a wrapper can observe a press on a
 * child without stealing it. `ElasticRow` used DOM `onPointerDown` for that and animated nothing on
 * either runtime; these three, driven from the shim's own listeners, work in both.
 */
function useResponder(props, ref) {
  const p = React.useRef(props);
  p.current = props;
  React.useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    let active = false;
    let pending = false;
    const mk = (e) => {
      const r = node.getBoundingClientRect();
      return {
        nativeEvent: {
          pageX: e.clientX, pageY: e.clientY,
          locationX: e.clientX - r.left, locationY: e.clientY - r.top,
          timestamp: e.timeStamp || Date.now(), identifier: e.pointerId ?? 0, target: node,
        },
        target: node, currentTarget: node,
        preventDefault: () => e.preventDefault(),
        stopPropagation: () => e.stopPropagation(),
      };
    };
    const down = (e) => {
      const c = p.current;
      c.onTouchStart?.(mk(e));
      if (!c.onStartShouldSetResponder && !c.onMoveShouldSetResponder) return;
      const ev = mk(e);
      pending = true;
      if (c.onStartShouldSetResponder && !c.onStartShouldSetResponder(ev)) return;
      active = true;
      try { node.setPointerCapture?.(e.pointerId); } catch (_) { /* capture is best-effort */ }
      c.onResponderGrant?.(ev);
    };
    /* RN asks `onMoveShouldSetResponder` on every move until someone claims the gesture. The shim only
       asked the start question, so a responder that claims on movement — a horizontal swipe, which must
       NOT claim on touch-down or it would eat every tap and scroll — was never granted at all. */
    const move = (e) => {
      const c = p.current;
      if (!active && pending && c.onMoveShouldSetResponder) {
        const ev = mk(e);
        if (c.onMoveShouldSetResponder(ev)) {
          active = true;
          try { node.setPointerCapture?.(e.pointerId); } catch (_) { /* best-effort */ }
          c.onResponderGrant?.(ev);
        }
        return;
      }
      if (active) c.onResponderMove?.(mk(e));
    };
    const up = (e) => { pending = false; p.current.onTouchEnd?.(mk(e)); if (!active) return; active = false; p.current.onResponderRelease?.(mk(e)); };
    const cancel = (e) => { pending = false; p.current.onTouchCancel?.(mk(e)); if (!active) return; active = false; p.current.onResponderTerminate?.(mk(e)); };
    const leave = (e) => { p.current.onTouchCancel?.(mk(e)); };
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', cancel);
    node.addEventListener('pointerleave', leave);
    return () => {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', cancel);
      node.removeEventListener('pointerleave', leave);
    };
  }, [ref]);
  return !!(props.onStartShouldSetResponder || props.onMoveShouldSetResponder || props.onResponderMove);

}

/**
 * `PanResponder`, ported. Same contract as RN's: one mutable `gestureState` reused across the whole
 * gesture — hold onto values, not onto the object.
 */
const PanResponderShim = {
  create(config = {}) {
    const g = {stateID: 0, moveX: 0, moveY: 0, x0: 0, y0: 0, dx: 0, dy: 0, vx: 0, vy: 0, numberActiveTouches: 0, _t: 0};
    const asBool = (fn, dflt) => {
      const f = (e) => (typeof fn === 'function' ? !!fn(e, g) : dflt);
      f._isDefault = typeof fn !== 'function';
      return f;
    };
    /* The gesture has to be measured BEFORE it is granted, or a move-claim predicate such as
       `Math.abs(g.dx) > 8` reads a stale zero forever. */
    const track = (e) => {
      const n = e.nativeEvent;
      if (!g._tracking) { g._tracking = true; g.x0 = n.pageX; g.y0 = n.pageY; }
      g.moveX = n.pageX; g.moveY = n.pageY; g.dx = n.pageX - g.x0; g.dy = n.pageY - g.y0;
    };
    const startQ = asBool(config.onStartShouldSetPanResponder, false);
    const moveQ = asBool(config.onMoveShouldSetPanResponder, false);
    const onStart = (e) => { g._tracking = false; track(e); return startQ(e); };
    onStart._isDefault = startQ._isDefault;
    const onMove = (e) => { track(e); return moveQ(e); };
    onMove._isDefault = moveQ._isDefault;
    return {
      panHandlers: {
        onStartShouldSetResponder: onStart,
        onMoveShouldSetResponder: onMove,
        onResponderTerminationRequest: asBool(config.onPanResponderTerminationRequest, true),
        onResponderGrant: (e) => {
          const n = e.nativeEvent;
          g.stateID += 1;
          if (!g._tracking) { g.x0 = n.pageX; g.y0 = n.pageY; }
          g.moveX = n.pageX; g.moveY = n.pageY;
          g.dx = n.pageX - g.x0; g.dy = n.pageY - g.y0; g.vx = 0; g.vy = 0;
          g.numberActiveTouches = 1; g._t = n.timestamp;
          config.onPanResponderGrant?.(e, g);
        },
        onResponderMove: (e) => {
          const n = e.nativeEvent;
          const dt = Math.max(1, n.timestamp - g._t);
          g.vx = (n.pageX - g.moveX) / dt; g.vy = (n.pageY - g.moveY) / dt;
          g.moveX = n.pageX; g.moveY = n.pageY;
          g.dx = n.pageX - g.x0; g.dy = n.pageY - g.y0;
          g._t = n.timestamp;
          config.onPanResponderMove?.(e, g);
        },
        onResponderRelease: (e) => { g.numberActiveTouches = 0; g._tracking = false; config.onPanResponderRelease?.(e, g); },
        onResponderTerminate: (e) => { g.numberActiveTouches = 0; g._tracking = false; config.onPanResponderTerminate?.(e, g); },
        onResponderReject: (e) => config.onPanResponderReject?.(e, g),
      },
    };
  },
};

/**
 * RN's accessibility role names are not all ARIA role names.
 *
 * The shim used to write `accessibilityRole` straight into `role`, so `accessibilityRole="adjustable"`
 * — RN's name for a slider — emitted `role="adjustable"`, which is not a role at all: the element
 * falls back to a plain div and announces as nothing. The five below are the whole divergence; every
 * other RN role name is already its ARIA name and passes through untouched.
 */
const ARIA_ROLE = {adjustable: 'slider', header: 'heading', imagebutton: 'button', image: 'img', keyboardkey: 'button', radiogroup: 'radiogroup', togglebutton: 'button'};
const ariaRole = (r) => (r ? ARIA_ROLE[r] || r : undefined);

/* ---------------------------------------------------------------- primitives */
/* RN's View defaults differ from a div's: column direction, no shrink, relative position, and
   overflow hidden is NOT the default but border-box sizing effectively is. Setting them explicitly
   is what makes preview layout match device layout.

   `flexShrink: 0` is the one that bites hardest and silently. CSS gives flex items `flex-shrink: 1`,
   RN gives them 0 — so a column that overflows gets its children SQUEEZED in the browser and left at
   full height on device. In a scrolling list that reads as rows overlapping each other: the text is
   drawn at its natural height inside a box the browser shrank. An explicit `flex: 1` still shrinks
   (that shorthand sets flexShrink itself), so only the default changes. */
const VIEW_BASE = {display: 'flex', flexDirection: 'column', alignContent: 'flex-start', flexShrink: 0, position: 'relative', boxSizing: 'border-box', minWidth: 0, minHeight: 0};

const ViewShim = React.forwardRef(function View(
  {style, children, onLayout, accessibilityLabel, accessibilityRole, accessible, testID, pointerEvents, ...rest}, ref) {
  const [inner, mergedRef] = useMergedRef(ref);
  useLayoutEvent(onLayout, inner);
  const isResponder = useResponder(rest, inner);
  return React.createElement('div', {
    ref: mergedRef,
    'aria-label': accessibilityLabel,
    role: ariaRole(accessibilityRole),
    'data-testid': testID,
    /* `none` only when the view claims the gesture on touch-down (a slider, a signature pad). One that
       claims on movement (a swipeable row) keeps vertical panning for the page, or every list row would
       block scrolling on a phone. */
    style: {...VIEW_BASE, ...(pointerEvents ? {pointerEvents} : null),
      ...(isResponder ? {touchAction: rest.onStartShouldSetResponder && !rest.onStartShouldSetResponder._isDefault ? 'none' : 'pan-y'} : null), ...toCss(style)},
    ...domProps(rest),
  }, children);
});

/* RN Text does not inherit typography across a View boundary and lays out inline. */
const TEXT_BASE = {display: 'inline', margin: 0, padding: 0, boxSizing: 'border-box', whiteSpace: 'pre-wrap'};

const TextShim = React.forwardRef(function Text(
  {style, children, numberOfLines, accessibilityLabel, accessibilityRole, allowFontScaling, testID, ...rest}, ref) {
  /* RN's `numberOfLines={1}` keeps ONE line and truncates with an ellipsis; it does not wrap and then
     hide the overflow. Implementing both cases through `-webkit-line-clamp` got that wrong in the way
     that matters most: with `white-space: pre-wrap` still in force the text wrapped and the clamp hid
     the second line, so "Export data" rendered as "Export" with no ellipsis and no other sign a word
     was missing. `scrollWidth` and `scrollHeight` both report as fitting in that state — the clamp
     consumes the overflow — so it does not even show up in a clipped-text probe, only in the render.

     One line is therefore the nowrap/ellipsis case, and only two-or-more lines uses the clamp. */
  const clamp = numberOfLines === 1
    ? {whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}
    : numberOfLines
    ? {display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: numberOfLines, overflow: 'hidden'}
    : null;
  return React.createElement('span', {
    ref,
    'aria-label': accessibilityLabel,
    role: ariaRole(accessibilityRole),
    'data-testid': testID,
    style: {...TEXT_BASE, ...clamp, ...toCss(style)},
    ...domProps(rest),
  }, children);
});

/**
 * Pressable. `style` may be a function of `{pressed, hovered, focused}` — RN supports pressed only,
 * react-native-web adds hovered and focused, and this shim provides all three so a component written
 * against the web set still behaves on device (the extra states just never fire).
 */
/* Which ARIA attribute carries RN's `selected`/`checked` depends on the role. The shim used to emit
   `aria-selected` everywhere, which is not allowed on a button or a radio, so a toggle IconButton, a
   filter Chip and every Radio announced no state at all. */
const SELECT_ROLES = new Set(['tab', 'option', 'gridcell', 'row', 'treeitem', 'columnheader', 'rowheader']);
const CHECK_ROLES = new Set(['radio', 'checkbox', 'switch', 'menuitemradio', 'menuitemcheckbox']);
const stateAttrs = (role, s) => {
  if (!s) return {};
  const o = {'aria-expanded': s.expanded, 'aria-busy': s.busy || undefined};
  if (SELECT_ROLES.has(role)) { o['aria-selected'] = s.selected; if (s.checked != null) o['aria-checked'] = s.checked; }
  else if (CHECK_ROLES.has(role)) o['aria-checked'] = s.checked ?? s.selected;
  else if (s.checked != null || s.selected != null) o['aria-pressed'] = s.checked ?? s.selected;
  return o;
};
/* RN gives a press to the innermost responder only; the DOM bubbles the click to every ancestor. A
   chip's remove button therefore also pressed the chip. Nested Pressables stop the event once handled. */
const InPressable = React.createContext(false);

const PressableShim = React.forwardRef(function Pressable(
  {style, children, onPress, onPressIn, onPressOut, disabled, accessibilityLabel, accessibilityRole = 'button',
   accessibilityState, onLayout, testID, onFocus, onBlur, hitSlop, ...rest}, ref) {
  const [inner, mergedRef] = useMergedRef(ref);
  useLayoutEvent(onLayout, inner);
  const [pressed, setPressed] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  /* When the last pointer press on this node happened. Focus that arrives within a frame or two of a
     press came FROM that press, and a ring on a mouse click is noise the pressed and hover state layers
     already answer. Everything else — Tab, arrow keys, the programmatic `focus()` a tablist calls when
     it moves selection — gets the ring.

     `:focus-visible` is the idiomatic way to draw this line and the wrong tool here: it is a browser
     heuristic over the last INPUT MODALITY, so it returns false for the programmatic focus the arrow-key
     tablist depends on whenever the session started with a mouse, and no synthetic event can reproduce
     it, which makes the behaviour untestable as well as wrong. A timestamp is deterministic. */
  const pressAt = React.useRef(0);
  const st = typeof style === 'function' ? style({pressed, hovered, focused}) : style;
  const kids = typeof children === 'function' ? children({pressed, hovered, focused}) : children;
  /* `hitSlop` was on the denylist, so it reached the DOM as nothing at all — and every component that
     documents "40dp visual, 48dp touch" (IconButton, Chip, Radio, Checkbox, Switch, SegmentedButton) was
     in fact 40dp on the web, with the comment explaining a padding that did not exist. Same mistake as
     `accessibilityValue`: a denylist entry means "not this spelling", not "not this information".

     An absolutely-positioned overlay extends the target without touching layout or the visual box. No
     z-index on it, deliberately: the first version set `zIndex: -1` reasoning that it would sit behind
     the parent's own background, so a press inside the box would reach the parent while the ring outside
     stayed hittable. That is wrong — `position: relative` with `z-index: auto` does NOT create a stacking
     context, so a negative-z child is painted behind the nearest ancestor stacking context instead, i.e.
     behind whatever ancestor draws the card or list background. Those ancestors then won the hit test
     across the entire slop ring and the target stayed 40dp.

     With no z-index the span is a positioned child at auto, painted in DOM order: above the parent's
     background, below every later positioned sibling. Since VIEW_BASE makes every View `relative` and the
     span is the FIRST child, a nested Pressable like a chip's remove button still wins its own press, and
     a press landing on the span bubbles to the Pressable as intended. */
  const slop = typeof hitSlop === 'number' ? {top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop} : hitSlop;
  const slopNode = slop && !disabled ? React.createElement('span', {
    key: '__slop', 'aria-hidden': true,
    style: {position: 'absolute',
      top: -(slop.top || 0), bottom: -(slop.bottom || 0), left: -(slop.left || 0), right: -(slop.right || 0)},
  }) : null;
  /* A consumer-supplied onClick has to be MERGED, not overwritten. The shim needs its own onClick to
     drive onPress, and spreading rest after it would silently drop the caller's handler — which is
     exactly what happens to web-era call sites during the migration, where `onClick` is still the
     idiom. Both run. */
  const {onClick: consumerClick, onKeyDown: consumerKeyDown, onKeyUp: consumerKeyUp, ...passthrough} = rest;
  const nested = React.useContext(InPressable);
  const role = ariaRole(accessibilityRole);
  const fire = (e) => { onPress?.(e); consumerClick?.(e); if (nested && (onPress || consumerClick)) e.stopPropagation(); };
  return React.createElement('div', {
    ref: mergedRef,
    role,
    tabIndex: disabled ? -1 : 0,
    'aria-label': accessibilityLabel,
    'aria-disabled': disabled || accessibilityState?.disabled || undefined,
    ...stateAttrs(role, accessibilityState),
    'data-testid': testID,
    onPointerDown: () => { pressAt.current = Date.now(); if (!disabled) { setPressed(true); onPressIn?.(); } },
    onPointerUp: () => { if (!disabled) { setPressed(false); onPressOut?.(); } },
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => { setHovered(false); setPressed(false); },
    onFocus: (e) => {
      setFocused(Date.now() - pressAt.current > 150);
      onFocus?.(e);
    },
    onBlur: (e) => { setFocused(false); onBlur?.(e); },
    onClick: (e) => { if (!disabled) fire(e); },
    /* Enter acts on keydown and ignores auto-repeat (holding Enter used to delete, delete, delete);
       Space acts on keyup, as a native button does, and only blocks page scroll on keydown. */
    onKeyDown: (e) => {
      consumerKeyDown?.(e);
      if (disabled || e.defaultPrevented) return;
      if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) fire(e); else if (nested) e.stopPropagation(); }
      else if (e.key === ' ') { e.preventDefault(); if (nested) e.stopPropagation(); }
    },
    onKeyUp: (e) => { consumerKeyUp?.(e); if (!disabled && e.key === ' ') { e.preventDefault(); fire(e); } },
    /* The M3 focus indicator, at the root rather than per component.

       `outline: 'none'` alone was here, which is the priority-one accessibility anti-pattern: it removed
       the browser's focus ring from EVERY Pressable in the library — button, icon button, chip, segment,
       tab, menu item — and put nothing back, so a keyboard user had no idea where they were. It also made
       the arrow-key tablist pointless: focus moved invisibly.

       `outline` rather than `boxShadow` on purpose: outline follows `border-radius`, so a pill button gets
       a pill ring, and it does not collide with the elevation shadows several of these components carry
       (a box-shadow ring would have to be composed with each one). 3dp at 2dp offset is MD3's own
       indicator spec. `secondary` is the token; the literal is the baseline value, used only where no
       theme has published the variable — on device this branch never runs, since RN draws no outline.

       Shown for keyboard and programmatic focus, suppressed for the focus a mouse press causes; see
       `pressAt` above for why that test is a timestamp and not `:focus-visible`. */
    style: {...VIEW_BASE, cursor: disabled ? 'default' : 'pointer', userSelect: 'none',
      outline: focused && !disabled ? '3px solid var(--md-sys-color-secondary, #625b71)' : 'none',
      outlineOffset: focused && !disabled ? '2px' : undefined, ...toCss(st)},
    ...domProps(passthrough),
  /* Variadic children, not an array: React demands keys for array children, and the caller's `kids`
     have none — passing `[slopNode, kids]` made every Pressable in the library log a key warning. */
  }, React.createElement(InPressable.Provider, {value: true}, slopNode, kids));
});

/* `::placeholder` cannot be styled inline, so `placeholderTextColor` was destructured and dropped: every
   placeholder in the library fell back to the browser grey, which lands near 2:1 on the dark-mode
   containers. One shared rule reads the colour from a custom property the input sets on itself. */
let inputSheet = false;
function ensureInputSheet() {
  if (inputSheet || typeof document === 'undefined') return;
  inputSheet = true;
  const el = document.createElement('style');
  el.setAttribute('data-rn-input', '');
  /* Second rule: browser autofill paints its own pale-yellow/blue background and black text over the
     field, which on a dark theme turns a filled-in field into a white slab with invisible caret. The
     long transition keeps the field's own colours; the text keeps the field's colour. */
  el.textContent = '[data-rn-ph]::placeholder{color:var(--rn-ph);opacity:1}'
    + '[data-rn-input]:-webkit-autofill,[data-rn-input]:-webkit-autofill:hover,[data-rn-input]:-webkit-autofill:focus'
    + '{-webkit-text-fill-color:currentColor;caret-color:inherit;transition:background-color 600000s 0s,color 600000s 0s}'
    + '[data-rn-input]:disabled{cursor:default;-webkit-text-fill-color:currentColor;opacity:1}';
  document.head.appendChild(el);
}
const ENTER_HINT = {search: 'search', done: 'done', go: 'go', next: 'next', send: 'send', previous: 'previous'};

const TextInputShim = React.forwardRef(function TextInput(
  {style, value, placeholder, placeholderTextColor, editable = true, onChangeText, onFocus, onBlur,
   keyboardType, secureTextEntry, multiline, accessibilityLabel, onKeyPress, onSubmitEditing,
   textContentType, autoComplete, focusRing = true, cursorColor, selectionColor, selectTextOnFocus,
   returnKeyType, numberOfLines, ...rest}, ref) {
  ensureInputSheet();
  /* `outline: none` below removed the browser ring and nothing put it back, so DatePicker, TimePicker,
     SearchBar and every other bare input showed no focus at all. Same M3 ring as Pressable; a field that
     draws its own focus border (TextField) opts out with `focusRing={false}`. */
  const [hasFocus, setHasFocus] = React.useState(false);
  /* `keyboardType` is about WHICH KEYBOARD to show, and `inputMode` is the web property that means that.
     Mapping it to `type="number"` instead was wrong in a way that only showed up once a field carried
     formatted text: a number input REJECTS a value like "529.982.247-24" and the browser silently
     empties it, so every masked numeric field rendered blank while its own state held the right string.
     `type="number"` also brings spinners and scroll-wheel editing, neither of which RN implies. */
  const type = secureTextEntry ? 'password' : keyboardType === 'email-address' ? 'email' : 'text';
  const inputMode = keyboardType === 'numeric' || keyboardType === 'number-pad' ? 'numeric'
    : keyboardType === 'decimal-pad' ? 'decimal'
    : keyboardType === 'phone-pad' ? 'tel'
    : keyboardType === 'email-address' ? 'email'
    : keyboardType === 'url' ? 'url' : undefined;
  const common = {
    ref, value, placeholder, disabled: !editable,
    'aria-label': accessibilityLabel,
    onChange: (e) => onChangeText?.(e.target.value),
    /* RN's `selectTextOnFocus`: a short numeric field (an hour, a quantity) is retyped, not edited. */
    onFocus: (e) => { setHasFocus(true); if (selectTextOnFocus) e.target.select?.(); onFocus?.(e); },
    onBlur: (e) => { setHasFocus(false); onBlur?.(e); },
    /* RN's keyboard protocol, translated rather than dropped. `onKeyPress` delivers
       `{nativeEvent: {key}}`; the DOM delivers a KeyboardEvent. Without this the arrow-key and Escape
       handling of a combobox (Autocomplete) existed on device and was dead in every preview. `Enter`
       also fires `onSubmitEditing`, which is the RN event for it on a single-line field. */
    onKeyDown: (onKeyPress || onSubmitEditing) ? (e) => {
      onKeyPress?.({nativeEvent: {key: e.key}, preventDefault: () => e.preventDefault()});
      if (e.key === 'Enter' && !multiline) onSubmitEditing?.({nativeEvent: {text: e.target.value}});
    } : undefined,
    /* `textContentType="oneTimeCode"` is iOS's SMS-code autofill hint; the web spelling of the same
       intent is `autocomplete="one-time-code"`, which is what makes Safari offer the code from Messages. */
    autoComplete: autoComplete || (textContentType === 'oneTimeCode' ? 'one-time-code' : undefined),
    enterKeyHint: ENTER_HINT[returnKeyType],
    'data-rn-ph': placeholderTextColor ? '' : undefined,
    'data-rn-input': '',
    style: {
      /* border-box: an input given `width: 100%` plus padding overflowed its parent by the padding
         (the DatePicker's keyboard field ran 32px past the card). */
      boxSizing: 'border-box', minWidth: 0,
      ...(placeholderTextColor ? {'--rn-ph': placeholderTextColor} : null),
      /* RN's cursorColor/selectionColor; the M3 caret is the field's active colour. */
      ...(cursorColor || selectionColor ? {caretColor: cursorColor || selectionColor} : null),
      /* A multiline field grows with its text instead of scrolling inside two rows. */
      ...(multiline ? {fieldSizing: 'content', overflowY: 'auto'} : null),
      border: 'none', outline: hasFocus && focusRing && editable ? '3px solid var(--md-sys-color-secondary, #625b71)' : 'none',
      outlineOffset: hasFocus && focusRing ? '2px' : undefined, borderRadius: focusRing ? 4 : undefined,
      background: 'transparent', width: '100%', margin: 0,
      font: 'inherit', color: 'inherit', resize: 'none',
      ...toCss(style),
    },
  };
  return multiline
    ? React.createElement('textarea', {...common, rows: numberOfLines || 1, ...domProps(rest)})
    : React.createElement('input', {...common, type, inputMode, ...domProps(rest)});
});

const ScrollViewShim = React.forwardRef(function ScrollView(
  {style, contentContainerStyle, horizontal, children, showsHorizontalScrollIndicator, showsVerticalScrollIndicator,
   onLayout, accessibilityRole, accessibilityLabel, accessible, testID, ...rest}, ref) {
  const [inner, mergedRef] = useMergedRef(ref);
  useLayoutEvent(onLayout, inner);
  const hideBar = showsHorizontalScrollIndicator === false || showsVerticalScrollIndicator === false;
  return React.createElement('div', {
    ref: mergedRef,
    /* Translated, not passed through. These two were not destructured, so they fell into `...rest` and
       `domProps` emitted them as raw lowercase HTML attributes — `accessibilityrole="list"` — while the
       real `role` and `aria-label` were never set. ViewShim directly above does this correctly; this
       shim never got the same treatment, so every ScrollView in the library lost its semantics:
       Carousel, scrollable Tabs, Menu, NavigationDrawer and Select all silently. */
    role: ariaRole(accessibilityRole),
    'aria-label': accessibilityLabel,
    'data-testid': testID,
    style: {
      ...VIEW_BASE,
      overflowX: horizontal ? 'auto' : 'hidden',
      overflowY: horizontal ? 'hidden' : 'auto',
      ...(hideBar ? {scrollbarWidth: 'none'} : null),
      ...toCss(style),
    },
    ...domProps(rest),
  }, React.createElement('div', {
    style: {...VIEW_BASE, flexDirection: horizontal ? 'row' : 'column', ...toCss(contentContainerStyle)},
  }, children));
});

/* ------------------------------------------------------------------ Animated */
/**
 * A minimal Animated. Covers Value, timing, spring, sequence, parallel, loop, interpolate and the
 * animated View/Text — which is everything this library's motion needs. Springs are integrated from
 * damping/stiffness/mass so the overshoot matches RN's own solver rather than approximating it with
 * an easing curve.
 */
class AnimatedValue {
  constructor(v) { this._v = v; this._subs = new Set(); }
  setValue(v) { this._v = v; this._subs.forEach((f) => f(v)); }
  addListener(f) { this._subs.add(f); return {remove: () => this._subs.delete(f)}; }
  removeAllListeners() { this._subs.clear(); }
  interpolate({inputRange, outputRange}) {
    const self = this;
    /* A string outputRange is the normal way to animate a rotation (`'0deg'` → `'360deg'`), and the
       first version of this snapped between the two endpoints at the midpoint instead of interpolating
       — which for a full turn means the ring jumps from 0° to 360°, two identical positions, and reads
       as not rotating at all. Numeric-with-unit strings are now interpolated on their number and
       re-suffixed with their unit; genuinely non-numeric ranges still snap, because there is nothing
       between two colours named as keywords. */
    const unitOf = (s) => (typeof s === 'string' ? /^(-?[\d.]+)([a-z%]*)$/i.exec(s.trim()) : null);
    const view = {
      __interpolated: true,
      get current() {
        const v = self._v;
        for (let i = 1; i < inputRange.length; i++) {
          if (v <= inputRange[i] || i === inputRange.length - 1) {
            const t = Math.max(0, Math.min(1, (v - inputRange[i - 1]) / (inputRange[i] - inputRange[i - 1] || 1)));
            const a = outputRange[i - 1], b = outputRange[i];
            if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
            const ma = unitOf(a), mb = unitOf(b);
            if (ma && mb && (ma[2] === mb[2] || !mb[2])) {
              const n = parseFloat(ma[1]) + (parseFloat(mb[1]) - parseFloat(ma[1])) * t;
              return `${Math.round(n * 1000) / 1000}${ma[2] || mb[2]}`;
            }
            return t < 0.5 ? a : b;
          }
        }
        return outputRange[0];
      },
      /* `view.current`, not `this.current`: inside the object literal `this` is the AnimatedValue,
         which has no `current` getter, so every interpolated listener reported undefined. */
      addListener: (f) => self.addListener(() => f({value: view.current})),
    };
    return view;
  }
}
/**
 * Reduced motion, read once per animation start so a change in the OS setting applies to the next
 * animation. `globalThis.__mdReducedMotion` lets a host (or a test) force it either way.
 */
export function prefersReducedMotion() {
  if (typeof globalThis !== 'undefined' && globalThis.__mdReducedMotion != null) return !!globalThis.__mdReducedMotion;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return false;
}
/** The same preference as live state: `AccessibilityInfo` on device, `matchMedia` on the web. */
export function useReducedMotion() {
  const [on, setOn] = React.useState(prefersReducedMotion);
  React.useEffect(() => {
    const ai = runtime && runtime.AccessibilityInfo;
    if (ai && typeof ai.addEventListener === 'function') {
      ai.isReduceMotionEnabled?.().then?.(setOn);
      const sub = ai.addEventListener('reduceMotionChanged', setOn);
      return () => sub?.remove?.();
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setOn(prefersReducedMotion());
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return on;
}

const resolveAnimated = (v) => (v instanceof AnimatedValue ? v._v : (v && v.__interpolated ? v.current : v));

const drive = (value, to, stepFn, done) => {
  let raf = 0;
  const start = performance.now();
  const from = value._v;
  const tick = (now) => {
    const t = (now - start) / 1000;
    const {v, finished} = stepFn(t, from, to);
    value.setValue(v);
    if (finished) { done?.({finished: true}); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
};

/**
 * One animation handle. `start` runs it, `stop` actually cancels the frame loop, and `reset` restores
 * the value it held before the first start.
 *
 * All three matter and none of them worked. `stop` was `() => {}`, so a component that stopped its
 * animation on unmount left a requestAnimationFrame loop running against a dead value — and `loop`
 * re-started the same animation without resetting, so the second iteration ran from its own end value
 * to itself: zero distance, no motion. The indeterminate spinner therefore turned once and stopped,
 * and because it turns exactly 360° the single turn was invisible — it read as a static ring.
 */
const makeAnim = (value, stepFn, toValue) => {
  let initial = null;
  let cancel = null;
  return {
    start: (cb) => {
      if (initial === null) initial = value._v;
      /* Reduced motion: arrive, do not travel. Every timing and spring in the library lands on its end
         value at once, so no component needs its own check. */
      if (prefersReducedMotion()) { value.setValue(toValue); cb?.({finished: true}); return undefined; }
      cancel = drive(value, toValue, stepFn, cb);
      return undefined;
    },
    stop: () => { cancel?.(); cancel = null; },
    reset: () => { cancel?.(); cancel = null; if (initial !== null) value.setValue(initial); },
  };
};

const AnimatedShim = {
  Value: AnimatedValue,
  timing: (value, {toValue, duration = 300, easing}) => makeAnim(value, (t, from, to) => {
    const k = Math.min(1, t * 1000 / duration);
    /* Honour the caller's easing. It used to be ignored in favour of a fixed ease-in-out, so the
       spinner — which asks for `Easing.linear` precisely because a rotation must not accelerate — sped
       up and slowed down on every turn. */
    const e = typeof easing === 'function' ? easing(k) : (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    return {v: from + (to - from) * e, finished: k >= 1};
  }, toValue),
  /* RN takes `damping` as a ratio when `stiffness` is given; convert to the coefficient the closed-form
     solution needs, so the overshoot is the spring's and not an eased guess. */
  spring: (value, {toValue, damping = 0.8, stiffness = 380, mass = 1}) => makeAnim(value, (t, from, to) => {
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping;
    let p;
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      p = 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
    } else {
      p = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    }
    const settled = Math.abs(1 - p) < 0.001 && t > 0.05;
    return {v: from + (to - from) * (settled ? 1 : p), finished: settled};
  }, toValue),
  sequence: (list) => ({
    start: (cb) => { let i = 0; const next = () => (i < list.length ? list[i++].start(next) : cb?.({finished: true})); next(); },
    stop: () => list.forEach((a) => a.stop?.()),
    reset: () => list.forEach((a) => a.reset?.()),
  }),
  parallel: (list) => ({
    start: (cb) => { list.forEach((a) => a.start()); cb?.({finished: true}); },
    stop: () => list.forEach((a) => a.stop?.()),
    reset: () => list.forEach((a) => a.reset?.()),
  }),
  loop: (anim, {iterations = -1} = {}) => {
    let stopped = false;
    let n = 0;
    return {
      start: (cb) => {
        stopped = false; n = 0;
        const run = () => {
          if (stopped) return;
          /* A loop is decoration by definition (a spinner, a pulse); under reduced motion it does not run. */
          if (prefersReducedMotion()) { anim.reset?.(); cb?.({finished: true}); return; }
          if (iterations >= 0 && n >= iterations) { cb?.({finished: true}); return; }
          n += 1;
          anim.reset?.();
          anim.start(run);
        };
        run();
      },
      stop: () => { stopped = true; anim.stop?.(); },
      reset: () => anim.reset?.(),
    };
  },
  View: React.forwardRef(function AnimatedView({style, ...rest}, ref) {
    const [, force] = React.useState(0);
    const flat = StyleSheetShim.flatten(style);
    /* The animated values in a style object are stable across renders even though the object is not,
       so the subscription keys on the values themselves. Without a dependency array this effect
       re-subscribed on every render — which each animation frame causes, so it churned continuously. */
    const animated = React.useMemo(
      () => Object.values(flat)
        .flatMap((v) => (Array.isArray(v) ? v.flatMap((x) => Object.values(x)) : [v]))
        .filter((v) => v instanceof AnimatedValue || (v && v.__interpolated)),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [JSON.stringify(Object.keys(flat))]
    );
    React.useEffect(() => {
      const subs = animated.map((v) => v.addListener(() => force((n) => n + 1)));
      return () => subs.forEach((s) => s.remove?.());
    }, [animated]);
    const resolved = {};
    for (const [k, v] of Object.entries(flat)) {
      resolved[k] = Array.isArray(v)
        ? v.map((x) => Object.fromEntries(Object.entries(x).map(([kk, vv]) => [kk, resolveAnimated(vv)])))
        : resolveAnimated(v);
    }
    return React.createElement(ViewShim, {ref, style: resolved, ...rest});
  }),
};
AnimatedShim.Text = AnimatedShim.View;

/* ------------------------------------------------------------------- platform */
const PlatformShim = {OS: 'web', select: (o) => o.web ?? o.default ?? o.native, Version: 0};
const DimensionsShim = {get: () => ({
  width: typeof window !== 'undefined' ? window.innerWidth : 390,
  height: typeof window !== 'undefined' ? window.innerHeight : 844,
  scale: 1, fontScale: 1,
}), addEventListener: () => ({remove: () => {}})};
/* `isRTL` reads the document direction instead of being hard-coded false. RN apps flip direction with
   I18nManager.forceRTL and a restart; a web preview flips it with `dir="rtl"` on <html>. Hard-coded,
   every component that consults it — Pagination's and Breadcrumbs' chevrons — drew LTR glyphs inside
   a mirrored row, which is the one RTL bug a sighted reviewer notices first. */
const I18nManagerShim = {
  get isRTL() { return typeof document !== 'undefined' && (document.documentElement.dir === 'rtl' || document.body?.dir === 'rtl'); },
  allowRTL: () => {},
  forceRTL: (on) => { if (typeof document !== 'undefined') document.documentElement.dir = on ? 'rtl' : 'ltr'; },
};
/* A minimal Easing. `timing` applies whichever of these the caller passes; real RN replaces the whole
   module. Present so `import {Easing}` resolves — and honoured, which it was not at first. */
/* Every curve here used to be linear (`ease: t => t`, `bezier: () => t => t`), so the M3 emphasized and
   standard curves passed to `timing` all ran at constant speed. A real cubic-bezier, solved by Newton. */
const bezier = (x1, y1, x2, y2) => {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = sx(t) - x; const d = dx(t); if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break; t -= e / d; }
    return sy(Math.max(0, Math.min(1, t)));
  };
};
const EasingShim = {
  linear: (t) => t, ease: bezier(0.25, 0.1, 0.25, 1), quad: (t) => t * t, cubic: (t) => t * t * t,
  poly: (n) => (t) => t ** n, sin: (t) => 1 - Math.cos((t * Math.PI) / 2), circle: (t) => 1 - Math.sqrt(1 - t * t),
  exp: (t) => (t === 0 ? 0 : 2 ** (10 * (t - 1))),
  in: (f) => f, out: (f) => (t) => 1 - f(1 - t), inOut: (f) => (t) => (t < 0.5 ? f(2 * t) / 2 : 1 - f(2 * (1 - t)) / 2),
  bezier,
  /* M3 curves, so components stop hard-coding them. */
  standard: bezier(0.2, 0, 0, 1), emphasizedDecelerate: bezier(0.05, 0.7, 0.1, 1), emphasizedAccelerate: bezier(0.3, 0, 0.8, 0.15),
};

/* `Image` was never shimmed because no component used it until `Avatar`. `source` is RN's `{uri}`
   object (or an array of them); `resizeMode` maps onto `object-fit`. `onError` is passed through as the
   DOM event so a component can fall back when the URL is dead. */
const ImageShim = React.forwardRef(function Image(
  {source, style, resizeMode = 'cover', onError, onLoad, accessibilityLabel, accessibilityIgnoresInvertColors, testID, ...rest}, ref) {
  const uri = Array.isArray(source) ? source[0]?.uri : (source && source.uri) || (typeof source === 'string' ? source : undefined);
  return React.createElement('img', {
    ref, src: uri, alt: accessibilityLabel || '', onError, onLoad, 'data-testid': testID,
    style: {display: 'block', objectFit: resizeMode === 'stretch' ? 'fill' : resizeMode, ...toCss(style)},
    ...domProps(rest),
  });
});

/* ------------------------------------------------------------- focus helpers */
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
/**
 * Modal focus for an overlay (Dialog, sheets, Menu, Select): moves focus in on open, keeps Tab inside,
 * closes on Escape and gives focus back to whatever had it before. Web only; on device the platform's
 * Modal does this. `ref` is the overlay surface.
 *
 * A LAYOUT effect, not a passive one: focus has to be inside the overlay in the same commit that puts
 * the overlay on screen. An app that marks the page behind a modal `aria-hidden` (or `inert`) in that
 * commit leaves the opener focused inside a hidden subtree until a passive effect runs — and Chromium
 * refuses the `aria-hidden` on an ancestor of the focused element, logs it, and the background stays
 * exposed to assistive tech. Moving focus before paint closes that window.
 *
 * The JSDoc types are for strict TypeScript consumers: this file is JS, and without them the options
 * object infers only its defaulted keys, so `{ref, onDismiss}` does not type-check from a `.tsx`.
 *
 * @param {boolean} open
 * @param {{ref?: {current: any}, onDismiss?: () => void, initialFocusRef?: {current: any}, trap?: boolean, restoreFocus?: boolean}} [options]
 */
export function useModalFocus(open, {ref, onDismiss, initialFocusRef, trap = true, restoreFocus = true} = {}) {
  const dismiss = React.useRef(onDismiss);
  dismiss.current = onDismiss;
  React.useLayoutEffect(() => {
    if (!open || runtime || typeof document === 'undefined') return undefined;
    const node = ref && ref.current;
    if (!node) return undefined;
    const prev = document.activeElement;
    const list = () => Array.from(node.querySelectorAll(FOCUSABLE)).filter((el) => el.getClientRects().length && !el.closest('[aria-hidden="true"]'));
    if (!node.contains(document.activeElement)) {
      const first = (initialFocusRef && initialFocusRef.current) || list()[0];
      if (first) first.focus({preventScroll: true});
      else { if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1'); node.focus({preventScroll: true}); }
    }
    const onKey = (e) => {
      if (e.key === 'Escape' && dismiss.current) { e.stopPropagation(); e.preventDefault(); dismiss.current(); return; }
      if (e.key !== 'Tab' || !trap) return;
      const f = list();
      if (!f.length) { e.preventDefault(); return; }
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      if (restoreFocus && prev && typeof prev.focus === 'function' && document.contains(prev)) prev.focus({preventScroll: true});
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
}
/**
 * Roving tabindex for a composite widget (tabs, segments, menu items, a day grid): one tab stop for the
 * whole set, arrows move inside it (mirrored under RTL), Home/End jump to the ends. `columns` turns
 * ↑/↓ into ±columns for a grid. Returns `itemProps(i)` to spread on each Pressable.
 */
/**
 * The opaque colour behind an element, for an outlined field's notched label. The notch is a patch of
 * the background drawn over the outline; a fixed `surface` patch showed as a pale box whenever the field
 * sat on a card, a dialog or a sheet. On the web the first opaque ancestor background is read after
 * layout; on device (and until then) `fallback` is used. An explicit colour from the caller still wins.
 */
export function useParentBackground(ref, enabled, fallback) {
  const [bg, setBg] = React.useState(null);
  React.useLayoutEffect(() => {
    if (!enabled || typeof window === 'undefined' || !ref.current || !ref.current.parentElement) return;
    for (let el = ref.current.parentElement; el; el = el.parentElement) {
      const c = getComputedStyle(el).backgroundColor;
      const m = /rgba?\(([^)]+)\)/.exec(c || '');
      if (!m) continue;
      const parts = m[1].split(',').map((x) => parseFloat(x));
      if (parts.length === 4 && parts[3] < 1) continue;
      if (c !== bg) setBg(c);
      return;
    }
  }, [enabled, fallback]);
  return bg || fallback;
}

export function useRovingFocus(count, {active = 0, orientation = 'horizontal', loop = true, columns = 0, onMove, isDisabled} = {}) {
  const refs = React.useRef([]);
  const [focusIdx, setFocusIdx] = React.useState(-1);
  const current = focusIdx >= 0 && focusIdx < count ? focusIdx : Math.max(0, Math.min(count - 1, active < 0 ? 0 : active));
  const go = (from, d) => {
    let i = from;
    for (let n = 0; n < count; n++) {
      i += d;
      if (loop) i = (i + count) % count; else if (i < 0 || i >= count) return;
      if (!isDisabled || !isDisabled(i)) break;
    }
    setFocusIdx(i); refs.current[i]?.focus?.(); onMove?.(i);
  };
  const keyDown = (i) => (e) => {
    const rtl = I18nManager.isRTL;
    const h = orientation !== 'vertical'; const v = orientation !== 'horizontal' || columns > 0;
    let d = 0;
    if (h && e.key === 'ArrowRight') d = rtl ? -1 : 1;
    else if (h && e.key === 'ArrowLeft') d = rtl ? 1 : -1;
    else if (v && e.key === 'ArrowDown') d = columns || 1;
    else if (v && e.key === 'ArrowUp') d = -(columns || 1);
    else if (e.key === 'Home') { e.preventDefault(); go(-1, 1); return; }
    else if (e.key === 'End') { e.preventDefault(); go(count, -1); return; }
    if (!d) return;
    e.preventDefault();
    if (Math.abs(d) > 1) { const t = i + d; if (t >= 0 && t < count) { setFocusIdx(t); refs.current[t]?.focus?.(); onMove?.(t); } return; }
    go(i, d);
  };
  return (i) => ({tabIndex: i === current ? 0 : -1, ref: (el) => { refs.current[i] = el; }, onKeyDown: keyDown(i), onFocus: () => setFocusIdx(i)});
}

export const View = runtime?.View || ViewShim;
export const Text = runtime?.Text || TextShim;
export const TextInput = runtime?.TextInput || TextInputShim;
export const Image = runtime?.Image || ImageShim;
export const Pressable = runtime?.Pressable || PressableShim;
export const ScrollView = runtime?.ScrollView || ScrollViewShim;
export const StyleSheet = runtime?.StyleSheet || StyleSheetShim;
export const Animated = runtime?.Animated || AnimatedShim;
export const Platform = runtime?.Platform || PlatformShim;
export const Dimensions = runtime?.Dimensions || DimensionsShim;
export const I18nManager = runtime?.I18nManager || I18nManagerShim;
export const Easing = runtime?.Easing || EasingShim;
export const PanResponder = runtime?.PanResponder || PanResponderShim;

/** True when the DOM fallback is in use rather than a real RN runtime. */
export const isPreviewShim = !runtime;
