import React from 'react';
import {denseFontScale} from '../../fontScale.js';
import {View, TextInput, Pressable, StyleSheet, Platform} from '../../rn';
import {inputFocusReset, inputCaret} from '../core/focusReset.js';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {metrics, withAlpha} from '../forms/TextField';
import type {PressState} from '../pressState';
import {StateLayer} from '../StateLayer';
import {TouchTarget, useSlop} from '../TouchTarget';

/**
 * Expressive search bar — a full-radius bar with a leading menu/search affordance and an optional
 * trailing avatar or action. This is the resting bar; the expanded "search view" (full-screen
 * results) is a screen in your app, not this component.
 */
export interface SearchBarProps {
  value?: string;
  placeholder?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  /** Name for the clear button shown while there is text. Default "Clear search". */
  clearLabel?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Overrides `placeholder` as the announced name. */
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingStart: 16, paddingEnd: 8, borderRadius: 9999, position: 'relative'},
  fill: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 9999},
  ring: {position: 'absolute', top: -5, bottom: -5, left: -5, right: -5, borderRadius: 9999, borderWidth: 3},
  /* Text sizes come from the theme's `bodyLarge` in the component. */
  input: {flex: 1, alignSelf: 'stretch'},
  clear: {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center'},
  slot: {flexDirection: 'row', alignItems: 'center'},
});

/* A `leading` or `trailing` slot is the caller's node (a menu button, an avatar), so `disabled` cannot be passed
   into it. It is wrapped instead, always (so toggling `disabled` never remounts it): while disabled no press
   reaches it (pointerEvents), on device it leaves the accessibility tree, and on the web it is `inert`, which
   also takes it out of the tab order. react-native-web drops an `inert` prop, so it is set on the node. */
function Slot({disabled, children}: {disabled: boolean; children: React.ReactNode}) {
  const ref = React.useRef<any>(null);
  /* A layout effect: a passive one runs a frame later, and a slot mounted disabled could be tabbed to in between. */
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.setAttribute) return;
    if (disabled) el.setAttribute('inert', ''); else el.removeAttribute('inert');
  }, [disabled]);
  return (
    <View ref={ref} pointerEvents={disabled ? 'none' : 'auto'} accessibilityElementsHidden={disabled}
      importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'} style={styles.slot}>
      {children}
    </View>
  );
}

/* The shim's focus ring hugged the inner input — a rectangle drawn inside a pill. The ring now follows
   the bar's own shape (3dp secondary at 2dp offset, the library's focus spec), hover adds the 8% state
   layer, and a clear button appears once there is something to clear. Enter shows the keyboard's
   search key. */
export function SearchBar({value = '', placeholder = 'Search', leading, trailing, onChangeText, onSubmit, clearLabel = 'Clear search', accessibilityLabel, disabled = false, autoFocus, style}: SearchBarProps) {
  const {colors, elevation, typescale} = useTheme();
  const [focused, setFocused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const ref = React.useRef<any>(null);
  const dim = withAlpha(colors.onSurface, 0.38);
  /* The 40dp clear button answers presses over 48dp: hitSlop on device, TouchTarget on the web (which ignores hitSlop). */
  const clearSlop = useSlop(40, 40);
  return (
    <View
      accessibilityRole={'search' as any}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      aria-disabled={disabled || undefined}
      onClick={(e: any) => { if (disabled) return; if (e?.target?.tagName !== 'INPUT' && !e?.target?.closest?.('[role=button]')) ref.current?.focus?.(); }}
      style={[styles.bar, {backgroundColor: disabled ? withAlpha(colors.onSurface, 0.04) : colors.surfaceContainerHigh}, disabled ? null : elevation.level1, style]}>
      {hovered && !focused && !disabled ? <View pointerEvents="none" style={[styles.fill, {backgroundColor: colors.onSurface, opacity: 0.08}]} /> : null}
      {focused ? <View pointerEvents="none" style={[styles.ring, {borderColor: colors.secondary}]} /> : null}
      {leading ? <Slot disabled={disabled}>{leading}</Slot> : <Icon name="search" size={24} color={disabled ? dim : colors.onSurfaceVariant} />}
      <TextInput
        {...denseFontScale}
        ref={ref}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={disabled ? dim : colors.onSurfaceVariant}
        editable={!disabled}
        autoFocus={autoFocus}
        cursorColor={colors.primary}
        focusRing={false}
        returnKeyType="search"
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        style={[styles.input, metrics(typescale.bodyLarge), {color: disabled ? dim : colors.onSurface}, inputFocusReset(Platform.OS === 'web'), inputCaret(Platform.OS === 'web', colors.primary)]}
      />
      {value && onChangeText && !disabled ? (
        <Pressable
          onPress={() => { onChangeText(''); ref.current?.focus?.(); }}
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={clearSlop}
          style={styles.clear}>
          {({pressed, hovered: over, focused: on}: PressState) => (<>
            <TouchTarget slop={clearSlop} />
            <StateLayer color={colors.onSurface} radius={20} pressed={pressed} hovered={over} focused={on} />
            <Icon name="close" size={24} color={colors.onSurfaceVariant} />
          </>)}
        </Pressable>
      ) : null}
      {trailing ? <Slot disabled={disabled}>{trailing}</Slot> : null}
    </View>
  );
}
