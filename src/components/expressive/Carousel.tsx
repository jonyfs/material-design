import React from 'react';
import {View, Text, ScrollView, Pressable, StyleSheet, Platform, Animated, I18nManager, useReducedMotion} from '../../rn';
import {elementDirection} from '../../rtl';
import {keylines, revealState, type Keylines} from './carouselKeylines';
import {useTheme} from '../../theme/ThemeContext';
import {webStyle} from '../../webStyle';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {isDev} from '../../isDev.js';

/**
 * Multi-browse carousel (M3 Expressive) — a horizontal strip of items at large/medium sizes so the
 * strip itself signals there is more to scroll.
 *
 * The web version cropped items with flex-basis and gated the crop on real overflow via a
 * ResizeObserver. RN has no ResizeObserver and no CSS flex-basis crop; the honest native form is a
 * horizontal ScrollView of fixed-width items with snap. Item media fills the tile; a caption sits on
 * a scrim at the bottom. `variant` sets the item width (multi-browse 240, hero 300, uncontained 200).
 *
 * Snap: multi-browse and hero stop on an item's leading edge, as M3 specifies; uncontained scrolls freely.
 * On device that is `snapToInterval` (item width plus the 8dp gap) with fast deceleration; react-native-web
 * ignores `snapToInterval`, so the web gets CSS scroll snap (`x mandatory` on the strip, `start` on each item).
 *
 * The scrim is not decoration. Caption text over media is white by definition — it cannot adapt to an
 * unknown photograph — so without something behind it the caption is legible only when the media
 * happens to be dark. This component's own doc promised a scrim and the code never drew one, so every
 * caption over a light tile rendered white-on-near-white: 1.22:1, invisible, in both the dashboard and
 * the landing template. A solid scrim rather than a gradient because RN has no gradient in the base
 * library, and a dependency is not worth it for a rectangle.
 *
 * The OPACITY is derived, not chosen. White text needs its background below 0.183 relative luminance to
 * clear 4.5:1; the lightest media this is likely to sit on is a container tint at about 0.79, and
 * 0.79 × (1 − o) ≤ 0.183 gives o ≥ 0.77. The first version used 0.6 picked by eye and measured 2.82:1
 * over a light tile — a scrim that exists to guarantee legibility over unknown media has to be sized by
 * the worst case it accepts, not by how it looks over the one example in front of you.
 *
 * `layout="keylines"` (the default, multi-browse only) is the M3 multi-browse carousel: large, medium and small items fill the
 * viewport and change width as the strip scrolls (`carouselKeylines.js`). The media keeps the large width and is
 * masked by its item, so it is not squashed; a small item hides its caption, which stays its accessible name. A small
 * item is therefore its media alone, so a strip with any item without `media` keeps the fixed widths. It also keeps
 * them with reduced motion, when every item fits, or in a strip too narrow for a 112dp large item.
 * `layout="fixed"` always does.
 */
/** `accessibilityLabel` names a selectable item that draws no `label` or `supporting` text; without it such a button
 *  has no name. When set, it replaces the drawn text as the name. */
export interface CarouselItem { key?: string; media?: React.ReactNode; label?: string; supporting?: string; accessibilityLabel?: string; }
export interface CarouselProps {
  items?: CarouselItem[];
  variant?: 'multi-browse' | 'hero' | 'uncontained';
  /** Multi-browse only: `keylines` (default) sizes items large, medium and small, when every item has `media`; `fixed` gives every item one width. */
  layout?: 'fixed' | 'keylines';
  onSelect?: (item: CarouselItem, index: number) => void;
  label?: string;
  style?: object;
}

/** True when an element tree shows text or an accessible name a button could take. What a custom component draws
 *  inside itself cannot be seen from here, so the warning says "may". */
function hasOwnName(node: React.ReactNode): boolean {
  if (typeof node === 'number') return true;
  if (typeof node === 'string') return node.trim() !== '';
  if (Array.isArray(node)) return node.some(hasOwnName);
  if (!React.isValidElement<Record<string, unknown>>(node)) return false;
  const p = node.props;
  if (p['aria-hidden'] || p.accessibilityElementsHidden) return false;
  return !!(p.accessibilityLabel || p['aria-label'] || p.alt) || hasOwnName(p.children as React.ReactNode);
}

const WIDTH = {'multi-browse': 240, hero: 300, uncontained: 200};
const GAP = 8;
/* The row's 2dp padding keeps the focus ring inside the strip; the snap positions skip it on both platforms. */
const PAD = 2;
const HEIGHT = 220;
const IS_WEB = Platform.OS === 'web';

const styles = StyleSheet.create({
  item: {height: HEIGHT, overflow: 'hidden', justifyContent: 'flex-end'},
  media: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  /* Sits between media and caption, sized to the caption rather than the tile, so it darkens only what
     it has to. `scrim` is the M3 role for exactly this and it is #000 in every one of the 100 themes,
     which is why the caption can stay white in both light and dark mode. */
  scrim: {position: 'absolute', left: 0, right: 0, bottom: 0, top: 0},
  caption: {padding: 16, gap: 2},
});

/* One interpolation per item: its value at every scroll stop, with the distance scrolled from the start as input. */
const track = (scrolled: Animated.Value, k: Keylines, at: (stop: number) => number) =>
  scrolled.interpolate({inputRange: k.states.map((_, s) => s * k.step), outputRange: k.states.map((_, s) => at(s)), extrapolate: 'clamp'});

export function Carousel({items = [], variant = 'multi-browse', onSelect, layout = 'keylines', label = 'Carousel', style}: CarouselProps) {
  const {colors, typescale, shape} = useTheme();
  const w = WIDTH[variant] || 240;
  const snap = variant !== 'uncontained';
  /* Warn once per mount, as SegmentedButton does for an unnamed segment. */
  const warned = React.useRef(false);
  if (!warned.current && onSelect && isDev() && items.some((it) => !it.label && !it.supporting && !it.accessibilityLabel && !hasOwnName(it.media))) {
    warned.current = true;
    console.warn('Carousel: pass accessibilityLabel (or label) for every selectable item; a media-only item may have no accessible name.');
  }
  const reduced = useReducedMotion();
  /* A small keyline item hides its caption: without media there would be nothing to see in it. */
  const browse = layout === 'keylines' && variant === 'multi-browse' && items.every((it) => it.media);
  const [viewport, setViewport] = React.useState(0);
  const k = browse && !reduced ? keylines(items.length, viewport - PAD * 2) : null;
  const interval = k ? k.step : w + GAP;
  const scroller = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrolled = React.useRef(new Animated.Value(0)).current;
  const distance = React.useRef(0);
  const maxScroll = k ? (k.states.length - 1) * k.step : 0;
  const webNode = (): any => (IS_WEB ? (scroller.current as any)?.getScrollableNode?.() : undefined);
  const isRtl = (node: any) => (node ? elementDirection(node) === 'rtl' : I18nManager.isRTL);
  /* Right to left, `scrollLeft` runs from 0 to -max on the web; on device the offset counts from the left edge. */
  const onScroll = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    distance.current = IS_WEB ? Math.abs(x) : I18nManager.isRTL ? maxScroll - x : x;
    scrolled.setValue(distance.current);
  };
  /* Keyboard focus on a medium, small or off-screen item scrolls until it is large. A pointer press also focuses,
     and must not move the item from under the pointer, so only visible focus counts on the web. */
  const reveal = (index: number, e: any) => {
    if (!k || (IS_WEB && !e?.target?.matches?.(':focus-visible'))) return;
    const node = webNode();
    const current = Math.round((node ? Math.abs(node.scrollLeft) : distance.current) / k.step);
    const to = revealState(k, current, index) * k.step;
    scroller.current?.scrollTo({x: isRtl(node) ? (node ? -to : maxScroll - to) : to, animated: true});
  };
  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="list"
      accessibilityLabel={label}
      /* Both stay attached: react-native-web only observes an `onLayout` present at mount, and `layout` can change later. */
      onLayout={(e) => setViewport(e.nativeEvent.layout.width)}
      onScroll={onScroll}
      scrollEventThrottle={16}
      snapToInterval={snap && !IS_WEB ? interval : undefined}
      snapToAlignment={snap && !IS_WEB ? 'start' : undefined}
      decelerationRate={snap && !IS_WEB ? 'fast' : undefined}
      style={[IS_WEB ? webStyle({scrollSnapType: snap ? 'x mandatory' : 'none', scrollPaddingInline: PAD}) : null, style]}>
      <View style={k ? {flexDirection: 'row', width: maxScroll + viewport, height: HEIGHT + PAD * 2} : {flexDirection: 'row', gap: GAP, padding: PAD}}>
        {/* Items move as the strip scrolls, so the web snaps to these fixed stops instead. */}
        {k && IS_WEB ? k.states.map((_, s) => (
          <View key={`stop-${s}`} style={[{position: 'absolute', top: 0, start: PAD + s * k.step, width: 1, height: 1}, webStyle({scrollSnapAlign: 'start'})]} />
        )) : null}
        {items.map((it, i) => (
          /* A list owns listitems, not buttons (axe aria-required-children). The button takes its name from what it
             shows, label and supporting text, so the visible text is in the name. */
          <Animated.View key={it.key ?? i} accessibilityRole="listitem" style={k ? {
            position: 'absolute', top: PAD, height: HEIGHT,
            start: track(scrolled, k, (s) => PAD + s * k.step + k.states[s]![i]!.x),
            width: track(scrolled, k, (s) => k.states[s]![i]!.width),
          } : null}>
          {/* Without onSelect a tile is content, not a control: no button role, no Tab stop, no press feedback. */}
          <Pressable
            onPress={onSelect ? () => onSelect(it, i) : undefined}
            onFocus={k ? (e) => reveal(i, e) : undefined}
            disabled={!onSelect}
            focusable={!!onSelect}
            accessibilityRole={onSelect ? 'button' : undefined}
            accessibilityLabel={onSelect ? it.accessibilityLabel : undefined}
            /* With fixed widths the tile is the web snap point (the strip's CSS scroll snap); on device snapToInterval does it. */
            style={[styles.item, {width: k ? '100%' : w, borderRadius: shape.extraLarge, backgroundColor: colors.surfaceContainerHigh},
              snap && IS_WEB && !k ? webStyle({scrollSnapAlign: 'start'}) : null]}>
            {({pressed, hovered, focused}: PressState) => (<>
            {/* In the keyline layout the media keeps the large width, centred, and the tile masks it. */}
            {it.media ? <View style={[styles.media, k ? {start: '50%', end: undefined, left: undefined, right: undefined, width: k.large, marginStart: -k.large / 2} : null]}>{it.media}</View> : null}
            {/* Between the media and the caption: the press, hover and focus layer tints the tile, and the caption stays on top. */}
            {onSelect ? <StateLayer color={colors.onSurface} radius={shape.extraLarge} pressed={pressed} hovered={hovered} focused={focused} /> : null}
            {it.label ? (
              <Animated.View style={[styles.caption, k ? {opacity: track(scrolled, k, (s) => (k.states[s]![i]!.width > k.small ? 1 : 0))} : null]}>
                {/* Not click-through: it is inside the Pressable, so a press on it still reaches the item, and the state
                    layer stays the only click-through tint in the tile. */}
                <View style={[styles.scrim, {backgroundColor: colors.scrim, opacity: 0.8}]} />
                <Text numberOfLines={k ? 1 : undefined} style={[typescale.titleMedium, {color: '#fff'}]}>{it.label}</Text>
                {it.supporting ? <Text numberOfLines={k ? 1 : undefined} style={[typescale.bodySmall, {color: 'rgba(255,255,255,0.85)'}]}>{it.supporting}</Text> : null}
              </Animated.View>
            ) : null}
            </>)}
          </Pressable>
          </Animated.View>
        ))}
      </View>
    </ScrollView>
  );
}

export const CenteredHeroCarousel = (p: CarouselProps) => <Carousel {...p} variant="hero" />;
export const UncontainedCarousel = (p: CarouselProps) => <Carousel {...p} variant="uncontained" />;
