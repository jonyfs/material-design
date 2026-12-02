import React from 'react';
import {View, Text, Pressable, StyleSheet, useModalFocus, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {spaceKeyHandler} from '../forms/space-key.js';
import {nextSelection, itemRole, isChecked, flattenGroups, type MenuSelectionMode} from './menuSelection.js';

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
 * gives focus back to the trigger. Checked state also shows a leading check, never colour alone.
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
  /** Escape. Focus returns to the trigger automatically. */
  onDismiss?: () => void;
  /** Names the menu for assistive technology. Default "Menu". */
  labels?: {menu?: string};
  style?: object;
}

const DEFAULT_LABELS = {menu: 'Menu'};
const NONE: string[] = [];

const ITEM_RADIUS = 12;

const styles = StyleSheet.create({
  surface: {minWidth: 220, maxWidth: '100%', gap: 2, alignSelf: 'flex-start'},
  group: {borderRadius: 16, paddingVertical: 4, overflow: 'hidden'},
  heading: {paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4},
  item: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 8, paddingHorizontal: 16, marginHorizontal: 4, marginVertical: 1, borderRadius: ITEM_RADIUS},
  check: {width: 24, height: 24, alignItems: 'center', justifyContent: 'center'},
});

export function GroupedMenu({open = true, groups, onSelectionChange, onAction, onDismiss, labels, style}: GroupedMenuProps) {
  const {colors, elevation, typescale} = useTheme();
  const l = {...DEFAULT_LABELS, ...labels};
  const surface = React.useRef(null);
  useModalFocus(open && !!onDismiss, {ref: surface, onDismiss, trap: false});
  const flat = flattenGroups(groups);
  const roving = useRovingFocus(flat.length, {orientation: 'vertical', isDisabled: (i) => !!flat[i]?.item.disabled});
  if (!open) return null;

  return (
    <View
      ref={surface}
      {...webProps({role: 'menu', 'aria-label': l.menu})}
      accessibilityLabel={l.menu}
      style={[styles.surface, elevation.level2, {borderRadius: 16}, style]}>
      {groups.map((g) => {
        const mode: MenuSelectionMode = g.selectionMode ?? 'none';
        const selected = g.selected ?? NONE;
        return (
          <View
            key={g.key}
            {...webProps({role: 'group', 'aria-label': g.label})}
            style={[styles.group, {backgroundColor: colors.surfaceContainerLow}]}>
            {g.label ? (
              <Text accessibilityElementsHidden aria-hidden style={[typescale.labelLarge, styles.heading, {color: colors.onSurfaceVariant}]}>{g.label}</Text>
            ) : null}
            {g.items.map((it) => {
              const idx = flat.findIndex((f) => f.groupKey === g.key && f.item.key === it.key);
              const checked = isChecked(mode, selected, it.key);
              const press = () => {
                if (it.disabled) return;
                if (mode === 'none') onAction?.(it.key, g.key);
                else onSelectionChange?.(g.key, nextSelection(mode, selected, it.key));
              };
              const rv = roving(idx);
              /* react-native-web activates on Space only for role=button, so checkbox and radio items need it added. */
              const onKeyDown = mode === 'none' ? rv.onKeyDown : (e: {key: string; repeat?: boolean; preventDefault?: () => void}) => { rv.onKeyDown(e); spaceKeyHandler(press)(e); };
              return (
                <Pressable
                  key={it.key}
                  {...rv}
                  {...webProps({onKeyDown})}
                  {...webProps({role: itemRole(mode), 'aria-checked': checked, 'aria-disabled': it.disabled || undefined})}
                  onPress={press}
                  disabled={it.disabled}
                  accessibilityState={{disabled: !!it.disabled, checked}}
                  style={[
                    styles.item,
                    checked ? {backgroundColor: colors.secondaryContainer} : null,
                    it.disabled ? {opacity: 0.38} : null,
                  ]}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={checked ? colors.onSecondaryContainer : colors.onSurface} radius={ITEM_RADIUS} pressed={pressed && !it.disabled} hovered={hovered && !it.disabled} focused={focused && !it.disabled} />
                  {mode !== 'none' ? (
                    <View style={styles.check}>{checked ? <Icon name="check" size={20} color={colors.onSecondaryContainer} /> : null}</View>
                  ) : null}
                  {it.icon}
                  <Text style={[typescale.labelLarge, {flex: 1, minWidth: 0, color: checked ? colors.onSecondaryContainer : colors.onSurface}]}>{it.label}</Text>
                  {it.trailing ? <Text style={[typescale.labelLarge, {flexShrink: 0, color: colors.onSurfaceVariant}]}>{it.trailing}</Text> : null}
                  </>)}
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
