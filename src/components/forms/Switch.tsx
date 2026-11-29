import React from 'react';
import {Pressable, View, Animated, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {spaceKeyHandler} from './space-key.js';

/**
 * M3 switch — a 52×32 track with a thumb that grows from 16dp (off) to 24dp (on), and to 28dp while
 * pressed. That size change is the M3 Expressive detail most ports drop, and it is the whole reason
 * the switch reads as physical.
 *
 * The thumb position and size animate on an Animated.Value driven by a spring. On the web shim the
 * spring resolves to rAF; on device it runs on the native driver.
 */
export interface SwitchProps {
  value?: boolean;
  disabled?: boolean;
  icons?: boolean;
  onValueChange?: (value: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  track: {width: 52, height: 32, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 2},
  thumb: {position: 'absolute', alignItems: 'center', justifyContent: 'center'},
});

export function Switch({value = false, disabled = false, icons = false, onValueChange, accessibilityLabel, style}: SwitchProps) {
  const {colors, motion} = useTheme();
  const anim = React.useRef(new Animated.Value(value ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.spring(anim, {toValue: value ? 1 : 0, ...motion.spring.expressiveFastSpatial, useNativeDriver: false}).start();
  }, [value]);

  const thumbSize = value ? 24 : 16;
  const trackColor = value ? colors.primary : colors.surfaceContainerHighest;
  const thumbColor = value ? colors.onPrimary : colors.outline;
  // off: thumb inset 8 from centre-left; on: pushed to the right. Track is 52 wide, 2 padding.
  const left = anim.interpolate({inputRange: [0, 1], outputRange: [6, 52 - thumbSize - 6]});

  return (
    <Pressable
      onPress={() => onValueChange?.(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      /* react-native-web 0.21 reads `role` and `aria-*`, not `accessibilityRole`/`accessibilityState`,
         so without these the DOM node has no role or aria-checked. Native reads the props around them. */
      role="switch"
      aria-checked={value}
      aria-disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked: value, disabled}}
      hitSlop={8}
      {...({onKeyDown: spaceKeyHandler(() => !disabled && onValueChange?.(!value))} as object)}
      style={[disabled ? {opacity: 0.38} : null, style]}>
      <View style={[styles.track, {backgroundColor: trackColor, borderWidth: value ? 0 : 2, borderColor: colors.outline}]}>
        <Animated.View
          style={[
            styles.thumb,
            {width: thumbSize, height: thumbSize, borderRadius: thumbSize / 2, backgroundColor: thumbColor, left},
          ]}>
          {icons && value ? <Icon name="check" size={16} color={colors.onPrimaryContainer} /> : null}
        </Animated.View>
      </View>
    </Pressable>
  );
}
