import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Pressable, Platform, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {TouchTarget, useMinTarget} from '../TouchTarget';
import {swatchSlop} from '../targetSlop';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {inkFor} from './swatchInk.js';

/**
 * Pick a colour from a curated set — a calendar's event colour, a tag, a brand accent at sign-up.
 *
 * Swatches, not a free picker. Almost every in-app colour choice is a choice among a few colours that
 * the product has already made legible on its own surfaces; a hue wheel hands the user a 16-million-way
 * way to produce unreadable text. If the colour seeds a whole theme, pass it to `schemeFromSeed` and let
 * the M3 tonal system derive legible roles from it.
 *
 * Each swatch carries a NAME, because "#B3231F" is not something a screen reader user can choose
 * between, and the check mark is drawn in whichever of black or white contrasts with that swatch.
 */
/** `value` is `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` or `rgba()`: the tick colour is computed from it. */
export interface Swatch { value: string; name: string; }
export interface ColorSwatchPickerProps {
  swatches: Swatch[];
  value?: string;
  onChange?: (value: string) => void;
  label?: string;
  size?: number;
  style?: object;
}

export function ColorSwatchPicker({swatches = [], value, onChange, label = 'Colour', size = 36, style}: ColorSwatchPickerProps) {
  const {colors} = useTheme();
  /* The ring is size + 8 and the gap 6, so each side may claim 3dp of it: 50dp at the default size. */
  const slop = swatchSlop(size, useMinTarget());
  /* On device the same slop is the Pressable's hitSlop, so it follows text size like the web target. */
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.row, style]}>
      {swatches.map((s) => {
        const on = s.value.toLowerCase() === (value || '').toLowerCase();
        return (
          <Pressable key={s.value} onPress={() => onChange?.(s.value)} accessibilityRole="radio"
            accessibilityState={{checked: on}} {...webProps(webAria({checked: on}))} accessibilityLabel={s.name} hitSlop={Platform.OS === 'web' ? undefined : slop}
            style={[styles.ring, {width: size + 8, height: size + 8, borderRadius: (size + 8) / 2, borderColor: on ? colors.onSurface : 'transparent'}]}>
            {({pressed, hovered, focused}: PressState) => (<>
              <TouchTarget slop={slop} border={2} />
              <View style={[styles.dot, {width: size, height: size, borderRadius: size / 2, backgroundColor: s.value, borderColor: colors.outlineVariant}]}>
                {on ? <Icon name="check" size={Math.round(size * 0.55)} color={inkFor(s.value, colors.surface)} /> : null}
              </View>
              {/* Over the colour dot (the ring border is 2dp, the dot sits inside it), tinted with the ink the check mark uses. */}
              <StateLayer color={inkFor(s.value, colors.surface)} radius={size / 2} pressed={pressed} hovered={hovered} focused={focused} ringOutward={2} style={{top: 2, left: 2, right: 2, bottom: 2}} />
            </>)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 6},
  ring: {borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  dot: {borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
});
