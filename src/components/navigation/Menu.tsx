import React from 'react';
import {Animated, View, Text, Pressable, ScrollView, StyleSheet, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import {tintIcon} from '../tintIcon';
import type {PressState} from '../pressState';
import {useMenuPresence} from './useMenuPresence';
import {webProps} from '../../webStyle';
import {spaceReleaseHandlers} from '../forms/space-key.js';

/**
 * A menu surface — a rounded elevated container of items, with optional leading icons, trailing
 * shortcut text, and dividers.
 *
 * This is the surface, not the anchoring. On the web the menu positioned itself against a trigger
 * and portalled out; RN has neither in the base library, so placement is the caller's job — render
 * this inside a Modal for an overlay menu, or inline for a contextual list. It takes `open` so it can
 * be conditionally shown without the caller unmounting it: keep it mounted and flip `open`, and it fades in
 * and out. A menu the caller unmounts just disappears.
 */
export interface MenuOption { key: string; label: string; icon?: React.ReactNode; trailing?: string; disabled?: boolean; divider?: boolean; }
export interface MenuProps {
  open?: boolean;
  options?: MenuOption[];
  onSelect?: (key: string) => void;
  /** Escape, or Android's hardware back. Return focus is automatic. */
  onDismiss?: () => void;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  surface: {minWidth: 200, maxWidth: '100%', paddingVertical: 8, overflow: 'hidden', alignSelf: 'flex-start'},
  item: {justifyContent: 'center', minHeight: 48, paddingVertical: 8, paddingHorizontal: 12},
  content: {flexDirection: 'row', alignItems: 'center', gap: 12},
  divider: {height: 1, marginVertical: 8},
});

export function Menu({open = true, options: liveOptions = [], onSelect, onDismiss, accessibilityLabel, style}: MenuProps) {
  const {colors, elevation, shape, state, typescale} = useTheme();
  const {mounted, content: options, motion, surfaceProps} = useMenuPresence(open, onDismiss, liveOptions);
  const roving = useRovingFocus(options.length, {orientation: 'vertical', active: options.findIndex((o) => !o.disabled), isDisabled: (i) => !!options[i]?.disabled});
  const spaceHeld = React.useRef<string | null>(null);
  if (!mounted) return null;
  return (
    <Animated.View {...surfaceProps} accessibilityRole={'menu' as any} accessibilityLabel={accessibilityLabel}
      style={[styles.surface, {backgroundColor: colors.surfaceContainer, borderRadius: shape.extraSmall}, elevation.level2, motion, style]}>
      <ScrollView style={{maxHeight: 320}}>
        {options.map((o, i) => {
          /* Disabled follows the M3 tones (#210): the content is onSurface at 38%, faded once, and the row is not. */
          const ink = o.disabled ? colors.onSurface : colors.onSurfaceVariant;
          const press = () => { if (open && !o.disabled) onSelect?.(o.key); };
          const rv = roving(i);
          /* react-native-web presses on Space only for role=button, so a menu item needs it added. */
          const space = spaceReleaseHandlers(press, spaceHeld, o.key);
          const onKeyDown = (e: {key: string; repeat?: boolean; preventDefault: () => void}) => { rv.onKeyDown(e); space.onKeyDown(e); };
          return (
          <View key={o.key} role="none">
            <Pressable
              {...rv}
              {...webProps({onKeyDown, onKeyUp: space.onKeyUp})}
              {...(open ? {} : {tabIndex: -1 as const})}
              onPress={press}
              disabled={open && !!o.disabled}
              accessibilityRole="menuitem"
              style={styles.item}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={colors.onSurface} pressed={pressed && !o.disabled} hovered={hovered && !o.disabled} focused={focused && !o.disabled} />
              <View style={[styles.content, o.disabled ? {opacity: state.disabledContent} : null]}>
                {tintIcon(o.icon, ink)}
                <Text style={[typescale.labelLarge, {flex: 1, minWidth: 0, color: colors.onSurface}]}>{o.label}</Text>
                {o.trailing ? <Text style={[typescale.labelLarge, {flexShrink: 0, color: ink}]}>{o.trailing}</Text> : null}
              </View>
              </>)}
            </Pressable>
            {o.divider && i < options.length - 1 ? <View role="separator" style={[styles.divider, {backgroundColor: colors.outlineVariant}]} /> : null}
          </View>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}
