import React from 'react';
import {Pressable, View, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';
import {Icon} from '../core/Icon.tsx';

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
  const on = checked || indeterminate;
  const active = error ? colors.error : colors.primary;

  return (
    <Pressable
      onPress={() => onChange?.(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked: indeterminate ? 'mixed' : checked, disabled}}
      hitSlop={4}
      style={[styles.root, disabled ? {opacity: 0.38} : null, style]}>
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
    </Pressable>
  );
}
