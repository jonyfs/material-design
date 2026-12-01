import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, useModalFocus, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * A menu surface — a rounded elevated container of items, with optional leading icons, trailing
 * shortcut text, and dividers.
 *
 * This is the surface, not the anchoring. On the web the menu positioned itself against a trigger
 * and portalled out; RN has neither in the base library, so placement is the caller's job — render
 * this inside a Modal for an overlay menu, or inline for a contextual list. It takes `open` so it can
 * be conditionally shown without the caller unmounting it.
 */
export interface MenuOption { key: string; label: string; icon?: React.ReactNode; trailing?: string; disabled?: boolean; divider?: boolean; }
export interface MenuProps {
  open?: boolean;
  options?: MenuOption[];
  onSelect?: (key: string) => void;
  /** Escape, or Tab out of the menu. Return focus is automatic. */
  onDismiss?: () => void;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  surface: {minWidth: 200, maxWidth: '100%', paddingVertical: 8, borderRadius: 4, overflow: 'hidden', alignSelf: 'flex-start'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 8, paddingHorizontal: 12},
  divider: {height: 1, marginVertical: 8},
});

export function Menu({open = true, options = [], onSelect, onDismiss, accessibilityLabel, style}: MenuProps) {
  const {colors, elevation, typescale} = useTheme();
  const surface = React.useRef(null);
  /* A menu is not a dialog: Tab leaves it (no trap), Escape closes it, focus goes back to the trigger. */
  useModalFocus(open && !!onDismiss, {ref: surface, onDismiss, trap: false});
  const roving = useRovingFocus(options.length, {orientation: 'vertical', isDisabled: (i) => !!options[i]?.disabled});
  if (!open) return null;
  return (
    <View ref={surface} accessibilityRole={'menu' as any} accessibilityLabel={accessibilityLabel}
      style={[styles.surface, {backgroundColor: colors.surfaceContainer}, elevation.level2, style]}>
      <ScrollView style={{maxHeight: 320}}>
        {options.map((o, i) => (
          <View key={o.key} role="none">
            <Pressable
              {...roving(i)}
              onPress={() => !o.disabled && onSelect?.(o.key)}
              disabled={o.disabled}
              accessibilityRole="menuitem"
              style={[styles.item, o.disabled ? {opacity: 0.38} : null]}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={colors.onSurface} pressed={pressed && !o.disabled} hovered={hovered && !o.disabled} focused={focused && !o.disabled} />
              {o.icon}
              <Text style={[typescale.labelLarge, {flex: 1, minWidth: 0, color: colors.onSurface}]}>{o.label}</Text>
              {o.trailing ? <Text style={[typescale.labelLarge, {flexShrink: 0, color: colors.onSurfaceVariant}]}>{o.trailing}</Text> : null}
              </>)}
            </Pressable>
            {o.divider ? <View role="separator" style={[styles.divider, {backgroundColor: colors.outlineVariant}]} /> : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
