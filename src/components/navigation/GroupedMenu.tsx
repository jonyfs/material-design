import React from 'react';
import {Animated, View, Text, Pressable, StyleSheet, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import {tintIcon} from '../tintIcon';
import type {PressState} from '../pressState';
import {spaceReleaseHandlers} from '../forms/space-key.js';
import {nextSelection, itemRole, isChecked, flattenGroups, type MenuSelectionMode} from './menuSelection.js';
import {useMenuPresence} from './useMenuPresence';

/**
 * Expressive menu (M3 Expressive): items organised in visually separate groups, where a group can hold
 * plain actions, a single choice, or several independent toggles. This is the checkable and selectable
 * menu item pattern of the expressive menus, which `Menu` (a flat list of actions) does not cover.
 *
 * Each group's `selected` is controlled and every change is reported as `onSelectionChange(groupKey,
 * next)`, so there is no hidden state to drift from the caller's. Choosing an item in a `single` or
 * `multiple` group does NOT close the menu, because those are settings, not commands; plain items call
 * `onAction`, and the caller decides whether that closes it.
 *
 * Roles: the surface is `menu`, each group is `group` named by its visible label, and items are
 * `menuitem`, `menuitemradio` (single) or `menuitemcheckbox` (multiple) with `aria-checked`. One roving
 * tab stop covers every item across all groups; arrows move, Home and End jump, Escape dismisses and
 * gives focus back to the trigger, and so does Android's hardware back. Checked state also shows a leading check,
 * never colour alone.
 *
 * Keep it mounted and flip `open`: it fades in and out. A menu the caller unmounts just disappears.
 */
export interface GroupedMenuItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  /** Trailing text such as a shortcut. */
  trailing?: string;
  disabled?: boolean;
}
export interface GroupedMenuGroup {
  key: string;
  /** Visible heading, also the group's accessible name. */
  label?: string;
  /** `none`: plain actions. `single`: one choice (radio). `multiple`: independent toggles (checkbox). */
  selectionMode?: MenuSelectionMode;
  /** Keys of the checked items. Ignored for `none`. */
  selected?: string[];
  items: GroupedMenuItem[];
}
export interface GroupedMenuProps {
  open?: boolean;
  groups: GroupedMenuGroup[];
  onSelectionChange?: (groupKey: string, selected: string[]) => void;
  onAction?: (itemKey: string, groupKey: string) => void;
  /** Escape, or Android's hardware back. Focus returns to the trigger automatically. */
  onDismiss?: () => void;
  /** Names the menu for assistive technology. Default "Menu". */
  labels?: {menu?: string};
  style?: object;
}

const DEFAULT_LABELS = {menu: 'Menu'};
const NONE: string[] = [];

const styles = StyleSheet.create({
  surface: {minWidth: 220, maxWidth: '100%', gap: 2, alignSelf: 'flex-start'},
  group: {paddingVertical: 4, overflow: 'hidden'},
  heading: {paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4},
  item: {justifyContent: 'center', minHeight: 48, paddingVertical: 8, paddingHorizontal: 16, marginHorizontal: 4, marginVertical: 1},
  content: {flexDirection: 'row', alignItems: 'center', gap: 12},
  check: {width: 24, height: 24, alignItems: 'center', justifyContent: 'center'},
});

export function GroupedMenu({open = true, groups: liveGroups, onSelectionChange, onAction, onDismiss, labels, style}: GroupedMenuProps) {
  const {colors, elevation, shape, state, typescale} = useTheme();
  const l = {...DEFAULT_LABELS, ...labels};
  const {mounted, content: groups, motion, surfaceProps} = useMenuPresence(open, onDismiss, liveGroups);
  const flat = flattenGroups(groups);
  const roving = useRovingFocus(flat.length, {orientation: 'vertical', active: flat.findIndex((f) => !f.item.disabled), isDisabled: (i) => !!flat[i]?.item.disabled});
  const spaceHeld = React.useRef<string | null>(null);
  if (!mounted) return null;

  return (
    <Animated.View
      {...surfaceProps}
      {...webProps({role: 'menu', 'aria-label': l.menu})}
      accessibilityLabel={l.menu}
      style={[styles.surface, elevation.level2, {borderRadius: shape.large}, motion, style]}>
      {groups.map((g) => {
        const mode: MenuSelectionMode = g.selectionMode ?? 'none';
        const selected = g.selected ?? NONE;
        return (
          <View
            key={g.key}
            {...webProps({role: 'group', 'aria-label': g.label})}
            style={[styles.group, {backgroundColor: colors.surfaceContainerLow, borderRadius: shape.large}]}>
            {g.label ? (
              <Text accessibilityElementsHidden aria-hidden style={[typescale.labelLarge, styles.heading, {color: colors.onSurfaceVariant}]}>{g.label}</Text>
            ) : null}
            {g.items.map((it) => {
              const idx = flat.findIndex((f) => f.groupKey === g.key && f.item.key === it.key);
              const checked = isChecked(mode, selected, it.key);
              const press = () => {
                if (it.disabled || !open) return;
                if (mode === 'none') onAction?.(it.key, g.key);
                else onSelectionChange?.(g.key, nextSelection(mode, selected, it.key));
              };
              const rv = roving(idx);
              /* react-native-web activates on Space only for role=button, so every menu item role needs it added. */
              const space = spaceReleaseHandlers(press, spaceHeld, `${g.key}\n${it.key}`);
              const onKeyDown = (e: {key: string; repeat?: boolean; preventDefault: () => void}) => { rv.onKeyDown(e); space.onKeyDown(e); };
              /* Disabled follows the M3 tones (#210): content onSurface at 38% and a checked item's container onSurface at
                 12%, as sibling layers, so neither multiplies the other and the row itself is not faded. */
              const ink = it.disabled ? colors.onSurface : checked ? colors.onSecondaryContainer : colors.onSurface;
              const quiet = it.disabled ? colors.onSurface : colors.onSurfaceVariant;
              return (
                <Pressable
                  key={it.key}
                  {...rv}
                  {...(open ? {} : {tabIndex: -1 as const})}
                  {...webProps({onKeyDown, onKeyUp: space.onKeyUp})}
                  {...webProps({role: itemRole(mode), 'aria-checked': checked, 'aria-disabled': it.disabled || undefined})}
                  onPress={press}
                  disabled={open && !!it.disabled}
                  accessibilityState={{disabled: !!it.disabled, checked}}
                  style={[
                    styles.item,
                    {borderRadius: shape.medium},
                    checked && !it.disabled ? {backgroundColor: colors.secondaryContainer} : null,
                  ]}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  {checked && it.disabled ? (
                    <View pointerEvents="none" style={[StyleSheet.absoluteFill, {backgroundColor: colors.onSurface, opacity: state.disabledContainer, borderRadius: shape.medium}]} />
                  ) : null}
                  <StateLayer color={ink} radius={shape.medium} pressed={pressed && !it.disabled} hovered={hovered && !it.disabled} focused={focused && !it.disabled} />
                  <View style={[styles.content, it.disabled ? {opacity: state.disabledContent} : null]}>
                    {mode !== 'none' ? (
                      <View style={styles.check}>{checked ? <Icon name="check" size={20} color={ink} /> : null}</View>
                    ) : null}
                    {tintIcon(it.icon, quiet)}
                    <Text style={[typescale.labelLarge, {flex: 1, minWidth: 0, color: ink}]}>{it.label}</Text>
                    {it.trailing ? <Text style={[typescale.labelLarge, {flexShrink: 0, color: quiet}]}>{it.trailing}</Text> : null}
                  </View>
                  </>)}
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </Animated.View>
  );
}
