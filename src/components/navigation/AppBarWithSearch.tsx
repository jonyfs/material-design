import React from 'react';
import {inputCaret} from '../core/focusReset.js';
import {View, Text, TextInput, Pressable, StyleSheet, useModalFocus, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {useDismissOnBack} from '../useDismissOnBack';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * Search app bar and its expanded full-screen view (M3 Expressive "contained" search).
 *
 * `AppBarWithSearch` is the resting state: a bar holding a filled search pill and trailing actions. The
 * pill is a single button whose visible text (the placeholder, or the current query) is its accessible
 * name, so voice control can say what it sees; pressing it calls `onExpand`.
 *
 * `ExpandedFullScreenSearchBar` is the expanded state, a full-screen layer with a real text field, a back
 * button and the results as `children`. Render it inside a container that fills the screen (RN has no
 * `position: fixed`). While open it behaves as a modal dialog: focus moves to the field, Tab stays inside,
 * Escape and Android's hardware back call `onClose`, and focus returns to the pill that opened it. It is controlled: `open` and
 * `query` come from the caller, so the two states can never disagree.
 */
export interface AppBarWithSearchProps {
  /** Shown while the query is empty. */
  placeholder?: string;
  /** The current query; shown in the pill instead of the placeholder when set. */
  query?: string;
  /** Leading content inside the pill. Defaults to a search icon. */
  leading?: React.ReactNode;
  /** Actions or an avatar after the pill. */
  trailing?: React.ReactNode;
  onExpand?: () => void;
  style?: object;
}

export interface ExpandedFullScreenSearchBarProps {
  open?: boolean;
  query?: string;
  placeholder?: string;
  onQueryChange?: (text: string) => void;
  onSubmit?: (text: string) => void;
  /** Back button, Escape, or Android's hardware back. */
  onClose?: () => void;
  /** Search results or suggestions. */
  children?: React.ReactNode;
  labels?: {search?: string; back?: string; clear?: string};
  style?: object;
}

const DEFAULT_LABELS = {search: 'Search', back: 'Close search', clear: 'Clear search'};

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8},
  pill: {flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, height: 56, paddingStart: 16, paddingEnd: 16, borderRadius: 9999},
  full: {position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, zIndex: 20},
  head: {flexDirection: 'row', alignItems: 'center', gap: 4, height: 72, paddingHorizontal: 4},
  field: {flex: 1, minWidth: 0, alignSelf: 'stretch'},
});

export function AppBarWithSearch({placeholder = 'Search', query = '', leading, trailing, onExpand, style}: AppBarWithSearchProps) {
  const {colors, shape, typescale} = useTheme();
  const text = query || placeholder;
  return (
    <View style={[styles.bar, {backgroundColor: colors.surface}, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text}
        {...webProps({'aria-haspopup': 'dialog'})}
        onPress={onExpand}
        style={[styles.pill, {backgroundColor: colors.surfaceContainerHigh}]}>
        {({pressed, hovered, focused}: PressState) => (<>
          <StateLayer color={colors.onSurface} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
          {leading ?? <Icon name="search" size={24} color={colors.onSurfaceVariant} />}
          <Text numberOfLines={1} style={[typescale.bodyLarge, {flex: 1, minWidth: 0, color: query ? colors.onSurface : colors.onSurfaceVariant}]}>{text}</Text>
        </>)}
      </Pressable>
      {trailing}
    </View>
  );
}

export function ExpandedFullScreenSearchBar({
  open = false, query = '', placeholder, onQueryChange, onSubmit, onClose, children, labels, style,
}: ExpandedFullScreenSearchBarProps) {
  const {colors, typescale} = useTheme();
  const {fontSize, lineHeight, letterSpacing} = typescale.bodyLarge;
  const l = {...DEFAULT_LABELS, ...labels};
  const surface = React.useRef(null);
  const input = React.useRef(null);
  useModalFocus(open, {ref: surface, onDismiss: onClose, initialFocusRef: input});
  useDismissOnBack(open, onClose);
  if (!open) return null;
  return (
    <View
      ref={surface}
      onAccessibilityEscape={onClose}
      {...webProps({role: 'dialog', 'aria-modal': true, 'aria-label': l.search})}
      style={[styles.full, {backgroundColor: colors.surfaceContainerHigh}, style]}>
      <View style={styles.head}>
        <IconButton size={48} accessibilityLabel={l.back} icon={<Icon name="arrow_back" />} {...(onClose ? {onPress: onClose} : {})} />
        <TextInput
          ref={input}
          value={query}
          placeholder={placeholder ?? l.search}
          placeholderTextColor={colors.onSurfaceVariant}
          returnKeyType="search"
          onChangeText={onQueryChange}
          onSubmitEditing={() => onSubmit?.(query)}
          accessibilityLabel={l.search}
          cursorColor={colors.primary}
          style={[styles.field, {fontSize, lineHeight, letterSpacing, color: colors.onSurface}, inputCaret(Platform.OS === 'web', colors.primary)]}
        />
        {query ? <IconButton size={48} accessibilityLabel={l.clear} icon={<Icon name="close" />} onPress={() => onQueryChange?.('')} /> : null}
      </View>
      <View style={{height: 1, backgroundColor: colors.outlineVariant}} />
      <View style={{flex: 1}}>{children}</View>
    </View>
  );
}
