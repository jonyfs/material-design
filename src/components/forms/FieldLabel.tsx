import React from 'react';
import {Animated, I18nManager, Platform, StyleSheet, Text, View, useReducedMotion, useWindowDimensions} from '../../rn';
import type {TextStyle} from '../../rn';
import {isRtlElement} from '../../rtl';
import {useTheme} from '../../theme/ThemeContext';
import {webProps, webStyle} from '../../webStyle';
import {useMotionValue} from '../useMotionValue';
import {labelTravel} from './labelTravel';

type Metrics = {fontSize: number; lineHeight: number; letterSpacing?: number | undefined};

export interface FieldLabelProps {
  children: React.ReactNode;
  floating: boolean;
  /** Type of the label at rest and of the floating one. */
  bodyLarge: Metrics;
  bodySmall: Metrics;
  /** From `fieldLayout`; `floatTop` is its `notchTop` for a notched label. */
  restTop: number;
  floatTop: number;
  /** The floating label sits on the outline, on a patch of the parent's `background` that begins at `start`. */
  notch?: {background: string; start: number} | undefined;
  color: string;
  face?: TextStyle | undefined;
}

/* The seam's Text, so the label keeps the theme's face. */
const AnimatedText = Animated.createAnimatedComponent(Text);
const NOTCH_PAD = 4;
const IS_WEB = Platform.OS === 'web';

const styles = StyleSheet.create({
  /* Cuts what a long label, drawn larger than it is laid out, would show past the end of the field while it travels. */
  clip: {position: 'absolute', bottom: 0, end: 0, overflow: 'hidden', zIndex: 1, pointerEvents: 'none'},
  /* The size of the box the label is placed in, so `top`, `start` and `maxWidth` mean what they mean in the field. */
  layer: {position: 'absolute', bottom: 0, end: 0, pointerEvents: 'none'},
  /* `start`/`end`, not left/right, so the label sits on the reading edge in RTL too. `end: 0` keeps an absolutely
     positioned Text from shrink-wrapping and wrapping onto the value in a narrow column. */
  label: {position: 'absolute', start: 0, end: 0, pointerEvents: 'none'},
});
/* Web: the patch of a notched label, as wide as its text, inside a line that fills the box like any other label. So it is on
   the side where its script starts, whatever the page's direction, and only the outline behind it is cut. */
const PATCH = webStyle({display: 'inline-block', verticalAlign: 'top'});

/** A colour that fades to each new `color` on the theme's effects spring, also under reduced motion. */
function useColorFade(color: string) {
  const {motion} = useTheme();
  /* The last three colours: a change half way through a fade carries on from the blend on screen. */
  const trail = React.useRef({colors: [color, color, color], step: 0}).current;
  if (trail.colors[2] !== color) {
    trail.colors = [...trail.colors.slice(1), color];
    trail.step += 1;
  }
  const {colors, step} = trail;
  const at = useMotionValue(step, {spring: motion.spring.standardDefaultEffects, kind: 'effects'});
  return step === 0 ? color : at.interpolate({inputRange: [step - 2, step - 1, step], outputRange: colors, extrapolate: 'clamp'});
}

/**
 * The floating label of TextField and ExpressiveTextField. It is laid out at its final place and size, and one spatial
 * spring takes it there from where it was, with a transform only (see `labelTravel`), on every platform. A field that
 * mounts with a value has its label up from the first frame. A label too long for the field is cut at its end on the way.
 *
 * Reduced motion: nothing travels. The label crossfades between its two places, and its colour still fades.
 *
 * The input carries the label as its accessible name, so the drawn one is hidden from assistive technology.
 */
export function FieldLabel({children, floating, bodyLarge, bodySmall, restTop, floatTop, notch, color, face}: FieldLabelProps) {
  const {motion} = useTheme();
  const reduced = useReducedMotion();
  const {fontScale} = useWindowDimensions();
  const layer = React.useRef<React.ComponentRef<typeof View>>(null);
  const text = React.useRef<React.ComponentRef<typeof Text>>(null);
  const [rtl, setRtl] = React.useState(I18nManager.isRTL);
  const [pageRtl, setPageRtl] = React.useState(I18nManager.isRTL);
  /* The edge the text holds on to. react-native-web aligns the text by its own direction (`dir="auto"`): an English label in
     a right-to-left page is on the left. Read in the commit that starts a move, before it is painted: page and text may have
     turned since. */
  React.useLayoutEffect(() => {
    setRtl(isRtlElement(text.current, I18nManager.isRTL));
    setPageRtl(isRtlElement(layer.current, I18nManager.isRTL));
  }, [floating]);
  const up = floating ? 1 : 0;
  /* Two drivers cannot share a view on a device: the transform is on the layer, the colour on the text. */
  const place = useMotionValue(up, {spring: motion.spring.standardFastSpatial, kind: 'spatial', native: true});
  const fade = useMotionValue(up, {spring: motion.spring.standardDefaultEffects, kind: 'effects'});
  const ink = useColorFade(color);

  /* The notch begins before the box at the page's start only. A label that runs against the page is at the other end. */
  const notchStart = notch && rtl === pageRtl ? notch.start : 0;
  const spots = {
    rest: {fontSize: bodyLarge.fontSize, lineHeight: bodyLarge.lineHeight, top: restTop, start: 0},
    float: {fontSize: bodySmall.fontSize, lineHeight: bodySmall.lineHeight, top: floatTop, start: notch ? notchStart + NOTCH_PAD : 0},
  };
  const travel = floating ? labelTravel(spots.rest, spots.float, fontScale) : labelTravel(spots.float, spots.rest, fontScale);
  const along = (away: number, home: number) => place.interpolate({inputRange: [0, 1], outputRange: floating ? [away, home] : [home, away]});
  const transform = [{translateX: along(rtl ? -travel.x : travel.x, 0)}, {translateY: along(travel.y, 0)}, {scale: along(travel.scale, 1)}];

  const drawn = (floated: boolean) => (
    <AnimatedText
      ref={floated === floating ? text : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      numberOfLines={1}
      {...(floated === floating ? {} : webProps({'aria-hidden': true}))}
      style={[IS_WEB && floated && notch ? PATCH : styles.label, face,
        floated ? bodySmall : {...bodyLarge, top: restTop},
        floated && !(IS_WEB && notch) ? {top: floatTop} : null,
        floated && notch ? {maxWidth: '100%', paddingHorizontal: NOTCH_PAD, backgroundColor: notch.background} : null,
        floated && notch && !IS_WEB ? {start: notch.start, end: undefined} : null,
        {color: ink},
        reduced ? {opacity: floated ? fade : fade.interpolate({inputRange: [0, 1], outputRange: [1, 0]})} : null]}>
      {children}
    </AnimatedText>
  );
  const label = (floated: boolean) => (IS_WEB && floated && notch
    ? <Text style={[styles.label, bodySmall, {top: floatTop, start: notch.start}]}>{drawn(floated)}</Text>
    : drawn(floated));
  /* The clip reaches as far as a notched label does: above the box, and before its start. It ends with the box. */
  const above = bodySmall.lineHeight;
  const before = Math.max(0, -(notch?.start ?? 0));
  return (
    <View style={[styles.clip, {top: -above, start: -before}]}>
      <Animated.View ref={layer} style={[styles.layer, {top: above, start: before, transformOrigin: rtl ? 'right top' : 'left top'}, reduced ? null : {transform}]}>
        {label(floating)}
        {reduced ? label(!floating) : null}
      </Animated.View>
    </View>
  );
}
