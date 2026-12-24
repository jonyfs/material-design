import React from 'react';
import {Text, Animated, Platform, StyleSheet, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {textFace} from '../../theme/typeface.js';

/**
 * A display heading whose weight responds to interaction or to scroll position.
 *
 * **This is the one component the port genuinely diminishes, and it is worth being exact about why.**
 * The web version animated three variable-font axes — weight, width and slant — continuously, through
 * `@property`-registered custom properties. React Native exposes no `font-variation-settings`
 * equivalent at all: there is no way to reach a variable axis, and no way to interpolate one. Nothing
 * in the RN API surface substitutes for it.
 *
 * So this SNAPS between static weights instead of morphing between axis values, and `wdth` and `slnt`
 * are dropped entirely rather than faked (a horizontal `scaleX` would distort the letterforms — the
 * stems thin out with the counters, which is precisely what a real width axis avoids). What is left
 * is honest: a weight change on interaction, driven by the same triggers.
 *
 * On the web the component keeps the full three-axis behaviour, because the DOM can do it.
 *
 * If continuous axis animation is essential to the design, the options are `react-native-skia` (which
 * can render variable fonts) or shipping the heading as an image. Both are outside this library.
 */
export interface VariableHeadingProps {
  children?: React.ReactNode;
  /** 'press' animates on touch; 'scroll' maps weight to scroll position; 'none' uses `axes`. */
  trigger?: 'press' | 'scroll' | 'none';
  /** Drive the axes yourself. On native only `wght` is honoured. */
  axes?: {wght: number; wdth?: number; slnt?: number};
  style?: object;
}

const WEB_FAMILY = 'Roboto Flex';

/** RN takes fontWeight as one of nine steps, so a continuous axis value has to land on one. */
const snapWeight = (w: number) => {
  const steps = [100, 200, 300, 400, 500, 600, 700, 800, 900];
  return String(steps.reduce((best, s) => (Math.abs(s - w) < Math.abs(best - w) ? s : best), 400));
};

const styles = StyleSheet.create({
  heading: {fontSize: 40, lineHeight: 42, letterSpacing: -0.8},
});

export function VariableHeading({children, trigger = 'press', axes, style}: VariableHeadingProps) {
  const theme = useTheme();
  const {colors, typescale} = theme;
  const web = Platform.OS === 'web';
  /* Reduced motion keeps the axis change but drops the 350 ms morph, as native already snaps. */
  const reduced = useReducedMotion();
  const transition = reduced ? 'none' : 'font-variation-settings 350ms cubic-bezier(.2,0,0,1)';
  const [active, setActive] = React.useState(false);
  const [scrollAxes, setScrollAxes] = React.useState<{wght: number; wdth: number; slnt: number} | null>(null);

  React.useEffect(() => {
    if (trigger !== 'scroll' || !web || typeof window === 'undefined') return undefined;
    const onScroll = () => {
      const k = Math.max(0, Math.min(1, window.scrollY / (window.innerHeight || 1)));
      setScrollAxes({wght: 200 + k * 700, wdth: 75 + k * 60, slnt: -k * 8});
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, [trigger, web]);

  const ACTIVE = {wght: 800, wdth: 130, slnt: -6};
  const live = axes || scrollAxes || (trigger === 'press' && active ? ACTIVE : null);

  /* The web branch keeps all three axes because the DOM can interpolate them; native gets the
     snapped weight and nothing else. Same component, each runtime doing what it can actually do. */
  const axisStyle = live
    ? web
      ? {
          fontFamily: `'${WEB_FAMILY}', ${typescale?.brand?.fontFamily || 'sans-serif'}`,
          fontVariationSettings: `'wght' ${live.wght}, 'wdth' ${live.wdth ?? 100}, 'slnt' ${live.slnt ?? 0}`,
          transition,
        }
      : {fontWeight: snapWeight(live.wght)}
    : web
    ? {
        fontFamily: `'${WEB_FAMILY}', ${typescale?.brand?.fontFamily || 'sans-serif'}`,
        fontVariationSettings: `'wght' 400, 'wdth' 100, 'slnt' 0`,
        transition,
      }
    : {fontWeight: '400'};

  /* A heading draws in the consumer's brand face. On the web the axes need Roboto Flex, so a `typescale`
     entry passed as `style`, which carries that face, must not replace it. */
  const brand = textFace(theme, 'brand', 'native').fontFamily;
  const keepAxes = web && brand && (StyleSheet.flatten(style) as {fontFamily?: string} | undefined)?.fontFamily === brand
    ? {fontFamily: axisStyle.fontFamily as string}
    : null;

  /* The press pair is gated to NATIVE, mirroring the pointer pair's gate to web. `onPressIn`/
     `onPressOut` are Pressable props: RN's Text accepts them, but the web shim renders Text as a
     <span>, which drops them and warns "Unknown event handler property" twice per heading. Ungated
     they were dead weight on the platform that already had the pointer handlers, and console noise. */
  return (
    <Text
      accessibilityRole="header"
      onPointerEnter={trigger === 'press' && web ? () => setActive(true) : undefined}
      onPointerLeave={trigger === 'press' && web ? () => setActive(false) : undefined}
      onPressIn={trigger === 'press' && !web ? () => setActive(true) : undefined}
      onPressOut={trigger === 'press' && !web ? () => setActive(false) : undefined}
      style={[styles.heading, {color: colors.onSurface}, !web && brand ? {fontFamily: brand} : null, axisStyle, style, keepAxes]}>
      {children}
    </Text>
  );
}
