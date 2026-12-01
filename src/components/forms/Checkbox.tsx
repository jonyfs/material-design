import React from 'react';
import {Pressable, View, StyleSheet} from '../../rn';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {TouchTarget, useSlop} from '../TouchTarget';
import {spaceKeyHandler} from './space-key.js';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';

/**
 * Checkbox with an 18dp box in a 40dp touch target.
 *
 * The check mark is an Icon glyph rather than a drawn SVG path, because the web build used a font
 * glyph and matching it keeps the two identical. Indeterminate is a separate glyph, not a CSS
 * pseudo-element, for the same reason.
 *
 * The 40dp target around an 18dp box is not decoration: RN gives no implicit hit expansion, so
 * without it the checkbox is a 18dp tap target, well under the 48dp minimum.
 */
export interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  error?: boolean;
  onChange?: (checked: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center'},
  box: {width: 18, height: 18, borderRadius: 2, alignItems: 'center', justifyContent: 'center'},
});

export function Checkbox({
  checked = false, indeterminate = false, disabled = false, error = false,
  onChange, accessibilityLabel, style,
}: CheckboxProps) {
  const {colors} = useTheme();
  /* 40dp box: 4dp a side lifts it to 48dp. Rows keep the label outside, 8dp away, so 4 never reaches it. */
  const slop = useSlop(40, 40, {x: 4, y: 4});
  const on = checked || indeterminate;
  const active = error ? colors.error : colors.primary;

  return (
    <Pressable
      onPress={() => onChange?.(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      /* react-native-web 0.21 reads `role` and `aria-*`, not `accessibilityRole`/`accessibilityState`,
         so without these the DOM node has no role or aria-checked. Native reads the props above. */
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked: indeterminate ? 'mixed' : checked, disabled}}
      hitSlop={4}
      {...(disabled ? null : ({onKeyDown: spaceKeyHandler(() => onChange?.(!checked))} as object))}
      style={[styles.root, disabled ? {opacity: 0.38} : null, style]}>
      {({pressed, hovered, focused}: PressState) => (<>
      {disabled ? null : <TouchTarget slop={slop} />}
      <StateLayer color={error ? colors.error : on ? active : colors.onSurface} radius={20} pressed={pressed && !disabled} hovered={hovered && !disabled} focused={focused && !disabled} />
      <View
        style={[
          styles.box,
          on
            ? {backgroundColor: active}
            : {borderWidth: 2, borderColor: error ? colors.error : colors.onSurfaceVariant},
        ]}>
        {on ? (
          <Icon
            name={indeterminate ? 'remove' : 'check'}
            size={16}
            color={error ? colors.onError : colors.onPrimary}
          />
        ) : null}
      </View>
      </>)}
    </Pressable>
  );
}
