import React from 'react';
import {View, StyleSheet, I18nManager, Platform, type ViewStyle} from '../../rn';
import {isRtlElement} from '../../rtl';
import {webProps} from '../../webStyle';
import {Svg, Path, Line, Rect, Defs, LinearGradient, Stop, G} from '../../svg';
import {useTheme} from '../../theme/ThemeContext';
import {MaterialShape} from '../expressive/MaterialShape';

/**
 * The bold opening area of a brand: a tonal container, generated art behind, your content on top.
 *
 * The art is shapes, gradients and lines only, no photo and no external file. Its colours are the roles of the theme
 * around it, so a brand's seed colour reaches it through `ThemeProvider`. `kind` picks the composition and `shapes`
 * the `MaterialShape`s in it. The art is hidden from assistive tech; color your own content with `onPrimaryContainer`.
 *
 * It opens a screen. For the one thing that matters now use `HighlightCard`, for anything else `Card`.
 */
export type HeroKind = 'masthead' | 'numerals' | 'monogram' | 'greeting' | 'shelf' | 'collage';

export interface HeroProps {
  /**
   * The composition: a striped band (`masthead`), a gradient (`numerals`), double rules (`monogram`), a cluster in one
   * corner (`greeting`), a grid (`shelf`) or scattered shapes (`collage`).
   */
  kind: HeroKind;
  /** `MaterialShape` names, up to five. A missing one is a circle. */
  shapes: string[];
  /** Sits at the bottom of the area. */
  children?: React.ReactNode;
  minHeight?: number;
  style?: ViewStyle;
}

/** Generated artwork of a hero. Only shapes, gradients and lines: no photo, no external file. */
function HeroArt({kind, shapes, w, h, rtl}: {kind: HeroKind; shapes: string[]; w: number; h: number; rtl: boolean}) {
  /* Per instance: `url(#id)` takes the first element with that id on the page. */
  const fade = 'fade' + React.useId().replace(/[^\w-]/g, '');
  const {colors} = useTheme();
  const [a, b, c, d, e] = shapes;
  const shape = (name: string | undefined, size: number, color: string, style: object, opacity = 1) => (
    <View style={[{position: 'absolute', opacity}, style]}><MaterialShape name={name ?? 'circle'} size={size} color={color} /></View>
  );
  const line = colors.outline;
  /* The stripes and the shelf are drawn from the right of their viewBox, so right to left flips them. The shapes use `end`. */
  const flip = (art: React.ReactNode) => <View testID="hero-art" style={rtl ? styles.flip : null}>{art}</View>;
  if (kind === 'masthead') {
    return (
      <>
        {flip(<Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="xMaxYMid slice">
          <G transform="rotate(18 300 110)">
            {Array.from({length: 14}, (_, i) => <Rect key={i} x={170 + i * 26} y={-80} width={13} height={400} fill={[colors.primary, colors.tertiary, colors.secondary][i % 3]!} opacity={0.2} />)}
          </G>
        </Svg>)}
        {shape(c, 72, colors.primary, {end: 14, bottom: 14}, 0.22)}
      </>
    );
  }
  if (kind === 'numerals') {
    return (
      <>
        <Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="none">
          <Defs><LinearGradient id={fade} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={colors.primaryContainer} /><Stop offset="1" stopColor={colors.tertiaryContainer} /></LinearGradient></Defs>
          <Rect width="400" height="220" fill={`url(#${fade})`} />
        </Svg>
        {shape(b, 120, colors.tertiary, {end: -24, top: -20}, 0.22)}
        {shape(a, 76, colors.primary, {end: 70, bottom: -18}, 0.2)}
        {shape(d, 54, colors.secondary, {end: 24, bottom: 40}, 0.24)}
      </>
    );
  }
  if (kind === 'monogram') {
    return (
      <Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="none">
        <Line x1="20" y1="14" x2="380" y2="14" stroke={colors.primary} strokeWidth="1" />
        <Line x1="20" y1="18" x2="380" y2="18" stroke={colors.primary} strokeWidth="0.5" opacity={0.6} />
        <Line x1="20" y1="202" x2="380" y2="202" stroke={colors.primary} strokeWidth="0.5" opacity={0.6} />
        <Line x1="20" y1="206" x2="380" y2="206" stroke={colors.primary} strokeWidth="1" />
      </Svg>
    );
  }
  if (kind === 'greeting') {
    return (
      <>
        {shape(a, 110, colors.tertiary, {end: -26, top: -22}, 0.26)}
        {shape(b, 84, colors.primary, {end: 56, bottom: -26}, 0.2)}
        {shape(c, 64, colors.secondary, {end: 14, bottom: 34}, 0.3)}
        {shape(e, 48, colors.tertiary, {end: 118, top: 10}, 0.22)}
      </>
    );
  }
  if (kind === 'shelf') {
    return (
      <>
        {flip(<Svg width={w} height={h} viewBox="0 0 400 220" preserveAspectRatio="xMaxYMid slice">
          {Array.from({length: 9}, (_, i) => <Line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="220" stroke={line} strokeWidth="0.5" opacity={0.16} />)}
          {Array.from({length: 5}, (_, i) => <Line key={`h${i}`} x1="0" y1={i * 55} x2="400" y2={i * 55} stroke={line} strokeWidth="0.5" opacity={0.16} />)}
          <Path d="M300 40 C330 40 350 62 350 96 C350 138 330 170 300 176 C270 170 250 138 250 96 C250 62 270 40 300 40 Z M268 118 L332 118 M286 96 L286 100 M314 96 L314 100" fill="none" stroke={colors.primary} strokeWidth="1.4" opacity={0.3} />
        </Svg>)}
        {shape(a, 40, colors.primary, {end: 20, bottom: 18}, 0.3)}
        {shape(b, 34, colors.tertiary, {end: 78, top: 18}, 0.3)}
      </>
    );
  }
  return (
    <>
      {shape(a, 150, colors.primary, {end: -34, top: -30}, 0.18)}
      {shape(b, 120, colors.tertiary, {end: 40, bottom: -36}, 0.22)}
      {shape(c, 90, colors.secondary, {end: 96, top: 20}, 0.22)}
      {shape(d, 70, colors.primary, {end: 4, bottom: 40}, 0.2)}
      {shape(e, 56, colors.tertiary, {end: 150, bottom: 8}, 0.2)}
    </>
  );
}

export function Hero({kind, shapes, children, minHeight = 220, style}: HeroProps) {
  const {colors, shape, mode} = useTheme() as ReturnType<typeof useTheme> & {mode?: 'light' | 'dark'};
  const [box, setBox] = React.useState({w: 0, h: 0});
  const root = React.useRef<React.ComponentRef<typeof View>>(null);
  const [rtl, setRtl] = React.useState(I18nManager.isRTL);
  /* One source for the whole art: the computed direction here, which the stripes are flipped by and which the art layer
     below hands to react-native-web, so the shapes' `end` agrees whether the page set `dir` or only CSS. */
  const readDirection = React.useCallback(() => setRtl(isRtlElement(root.current, I18nManager.isRTL)), []);
  React.useLayoutEffect(readDirection);
  /* A parent can turn without resizing or re-rendering the hero. */
  React.useEffect(() => {
    const el = root.current as unknown as Node | null;
    /* Web only: React Native has a MutationObserver too, which takes `childList` and no attributes. */
    if (Platform.OS !== 'web' || typeof MutationObserver === 'undefined' || !el || !('nodeType' in el)) return undefined;
    const seen = new MutationObserver(readDirection);
    for (let n = el.parentNode; n && n.nodeType === 1; n = n.parentNode) seen.observe(n, {attributes: true, attributeFilter: ['dir', 'style', 'class']});
    return () => seen.disconnect();
  }, [readDirection]);
  return (
    <View ref={root} onLayout={(e) => setBox({w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height)})} style={[{backgroundColor: colors.primaryContainer, borderRadius: shape.extraLarge, overflow: 'hidden', minHeight}, style]}>
      {/* Light shapes on a dark container eat the contrast of the text on top (3.5:1), so the art is dimmed there. */}
      <View {...webProps({dir: rtl ? 'rtl' : 'ltr'})} pointerEvents="none" style={[StyleSheet.absoluteFill, mode === 'dark' && {opacity: 0.6}]} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {box.w > 0 ? <HeroArt kind={kind} shapes={shapes} w={box.w} h={box.h} rtl={rtl} /> : null}
      </View>
      <View style={{padding: 20, gap: 12, flex: 1, justifyContent: 'flex-end'}}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  flip: {transform: [{scaleX: -1}]},
});
