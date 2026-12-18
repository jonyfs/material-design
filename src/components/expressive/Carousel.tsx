import React from 'react';
import {View, Text, ScrollView, Pressable, StyleSheet, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webStyle} from '../../webStyle';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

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
 */
export interface CarouselItem { key?: string; media?: React.ReactNode; label?: string; supporting?: string; }
export interface CarouselProps {
  items?: CarouselItem[];
  variant?: 'multi-browse' | 'hero' | 'uncontained';
  onSelect?: (item: CarouselItem, index: number) => void;
  label?: string;
  style?: object;
}

const WIDTH = {'multi-browse': 240, hero: 300, uncontained: 200};
const GAP = 8;
/* The row's 2dp padding keeps the focus ring inside the strip; the snap positions skip it on both platforms. */
const PAD = 2;
const IS_WEB = Platform.OS === 'web';

const styles = StyleSheet.create({
  item: {height: 220, overflow: 'hidden', justifyContent: 'flex-end'},
  media: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0},
  /* Sits between media and caption, sized to the caption rather than the tile, so it darkens only what
     it has to. `scrim` is the M3 role for exactly this and it is #000 in every one of the 100 themes,
     which is why the caption can stay white in both light and dark mode. */
  scrim: {position: 'absolute', left: 0, right: 0, bottom: 0, top: 0},
  caption: {padding: 16, gap: 2},
});

export function Carousel({items = [], variant = 'multi-browse', onSelect, label = 'Carousel', style}: CarouselProps) {
  const {colors, typescale, shape} = useTheme();
  const w = WIDTH[variant] || 240;
  const snap = variant !== 'uncontained';
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="list"
      accessibilityLabel={label}
      snapToInterval={snap && !IS_WEB ? w + GAP : undefined}
      snapToAlignment={snap && !IS_WEB ? 'start' : undefined}
      decelerationRate={snap && !IS_WEB ? 'fast' : undefined}
      style={[IS_WEB ? webStyle({scrollSnapType: snap ? 'x mandatory' : 'none', scrollPaddingInline: PAD}) : null, style]}>
      <View style={{flexDirection: 'row', gap: GAP, padding: PAD}}>
        {items.map((it, i) => (
          /* A list owns listitems, not buttons (axe aria-required-children). The button takes its name from what it
             shows, label and supporting text, so the visible text is in the name. */
          <View key={it.key ?? i} accessibilityRole="listitem">
          {/* Without onSelect a tile is content, not a control: no button role, no Tab stop, no press feedback. */}
          <Pressable
            onPress={onSelect ? () => onSelect(it, i) : undefined}
            disabled={!onSelect}
            focusable={!!onSelect}
            accessibilityRole={onSelect ? 'button' : undefined}
            /* The tile is the web snap point (the strip's CSS scroll snap); on device snapToInterval does it. */
            style={[styles.item, {width: variant === 'uncontained' ? 200 : w, borderRadius: shape.extraLarge, backgroundColor: colors.surfaceContainerHigh},
              snap && IS_WEB ? webStyle({scrollSnapAlign: 'start'}) : null]}>
            {({pressed, hovered, focused}: PressState) => (<>
            {it.media ? <View style={styles.media}>{it.media}</View> : null}
            {/* Between the media and the caption: the press, hover and focus layer tints the tile, and the caption stays on top. */}
            {onSelect ? <StateLayer color={colors.onSurface} radius={shape.extraLarge} pressed={pressed} hovered={hovered} focused={focused} /> : null}
            {it.label ? (
              <View style={styles.caption}>
                {/* Not click-through: it is inside the Pressable, so a press on it still reaches the item, and the state
                    layer stays the only click-through tint in the tile. */}
                <View style={[styles.scrim, {backgroundColor: colors.scrim, opacity: 0.8}]} />
                <Text style={[typescale.titleMedium, {color: '#fff'}]}>{it.label}</Text>
                {it.supporting ? <Text style={[typescale.bodySmall, {color: 'rgba(255,255,255,0.85)'}]}>{it.supporting}</Text> : null}
              </View>
            ) : null}
            </>)}
          </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export const CenteredHeroCarousel = (p: CarouselProps) => <Carousel {...p} variant="hero" />;
export const UncontainedCarousel = (p: CarouselProps) => <Carousel {...p} variant="uncontained" />;
