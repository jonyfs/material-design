import React from 'react';
import {View, Text, TextInput, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {withAlpha} from './TextField';

/**
 * A small integer with − and + — quantity in a cart, guests on a booking, sessions in a package.
 *
 * The number in the middle is a real input, not a label: typing "12" is faster than twelve taps, and a
 * stepper that only steps is a trap above ~5. Typed values are clamped on blur, not on every keystroke,
 * so deleting "10" to type "8" does not snap to `min` halfway through.
 *
 * At the limits the button disables rather than doing nothing, so the user sees why the count stopped.
 * The text field is the `spinbutton` with `aria-valuemin/max/now`, which is the role screen readers know how
 * to drive with the arrow keys. The surrounding group only carries the label.
 */
export interface NumberStepperProps {
  value?: number;
  onChange?: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  /** Unit after the number, e.g. "pax" or "x". */
  suffix?: string;
  disabled?: boolean;
  style?: object;
}

export function NumberStepper({value = 0, onChange, min = 0, max = 99, step = 1, label = 'Quantity', suffix, disabled, style}: NumberStepperProps) {
  const {colors, typescale, shape} = useTheme();
  const [draft, setDraft] = React.useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const set = (n: number) => onChange?.(clamp(n));
  const commit = () => { if (draft != null) { const n = parseInt(draft, 10); set(isNaN(n) ? value : n); setDraft(null); } };
  /* With the unit, or a screen reader reads a bare number. */
  const text = value + (suffix ? ' ' + suffix : '');
  return (
    <View
      accessibilityRole="group"
      accessibilityLabel={label}
      aria-disabled={disabled || undefined}
      style={[styles.row, {borderColor: disabled ? withAlpha(colors.onSurface, 0.12) : colors.outline, borderRadius: shape.full}, style]}>
      <IconButton variant="standard" icon={<Icon name="remove" />} accessibilityLabel={'Decrease ' + label} disabled={disabled || value <= min} onPress={() => set(value - step)} />
      <View style={styles.mid}>
        <TextInput
          value={draft ?? String(value)}
          onChangeText={(t) => setDraft(t.replace(/\D/g, ''))}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="number-pad"
          selectTextOnFocus
          cursorColor={colors.primary}
          editable={!disabled}
          accessibilityRole="spinbutton"
          accessibilityLabel={label}
          accessibilityValue={{min, max, now: value, text}}
          /* react-native-web 0.21 drops accessibilityValue, so the web gets the ARIA itself. */
          {...webProps({'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': value, 'aria-valuetext': text})}
          style={[typescale.titleMedium, styles.input, {color: disabled ? withAlpha(colors.onSurface, 0.38) : colors.onSurface}]}
        />
        {suffix ? <Text style={[typescale.bodySmall, {color: disabled ? withAlpha(colors.onSurface, 0.38) : colors.onSurfaceVariant}]}>{suffix}</Text> : null}
      </View>
      <IconButton variant="standard" icon={<Icon name="add" />} accessibilityLabel={'Increase ' + label} disabled={disabled || value >= max} onPress={() => set(value + step)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: 4, minHeight: 48},
  mid: {flexDirection: 'row', alignItems: 'baseline', gap: 4, minWidth: 48, justifyContent: 'center'},
  input: {width: 40, textAlign: 'center', padding: 0, fontVariant: ['tabular-nums']},
});
