/**
 * `Pressable` for the seam. On the web it is React Native's own (react-native-web already reports `focused`). On a
 * device React Native's `Pressable` passes only `pressed` to its render functions, so this adds `focused` from
 * `onFocus` and `onBlur`, which is what `StateLayer` draws the keyboard focus ring from.
 *
 * Android emits these events for a hardware keyboard or D-pad. A touch does not focus a View there, so no input
 * modality is tracked. React Native 0.89 does not emit them for keyboard focus on iOS (tvOS aside).
 */
import React from 'react';
import {Platform, Pressable as RNPressable, type PressableProps} from 'react-native';
import {isOwnFocusEvent} from './keyboardFocus.js';

export function withKeyboardFocus(Base: React.ComponentType<any>) {
  return React.forwardRef<any, PressableProps>(function FocusPressable({children, style, onFocus, onBlur, disabled, ...rest}, ref) {
    const [focused, setFocused] = React.useState(false);
    const withFocus = (value: unknown) => typeof value === 'function'
      ? (state: object) => value({...state, focused: focused && !disabled})
      : value;
    return (
      <Base
        ref={ref}
        {...rest}
        disabled={disabled}
        onFocus={(e: any) => { if (isOwnFocusEvent(e)) setFocused(true); onFocus?.(e); }}
        onBlur={(e: any) => { if (isOwnFocusEvent(e)) setFocused(false); onBlur?.(e); }}
        style={withFocus(style)}>
        {withFocus(children) as React.ReactNode}
      </Base>
    );
  });
}

export const Pressable = (Platform.OS === 'web' ? RNPressable : withKeyboardFocus(RNPressable)) as typeof RNPressable;
