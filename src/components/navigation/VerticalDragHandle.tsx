import React from 'react';
import {View, StyleSheet, PanResponder, I18nManager} from '../../rn';
import type {PanResponderGestureState} from 'react-native';
import {useTheme} from '../../theme/ThemeContext';
import {webProps, webStyle} from '../../webStyle';
import {dragValue, splitterKey} from './dragHandle.js';
import {isRtlElement} from '../../rtl';

/**
 * Vertical drag handle (M3 Expressive): the thin bar between two side-by-side panes that you drag to
 * resize them, for list-detail and supporting-pane layouts.
 *
 * It is a window splitter: `role="separator"` that is focusable and carries `aria-valuenow`, `min` and
 * `max` for the size of the pane BEFORE it. Controlled: `value` is that size in dp and `onValueChange`
 * reports drags and keys, so the handle and the panes can never disagree. Arrows resize by `step` (and
 * are mirrored in RTL, where the pane before the handle is on the right; on the web a `dir="rtl"` parent counts),
 * Home and End jump to the ends.
 *
 * The visible bar is 4dp wide, but the pressable itself is 48dp wide (hitSlop does nothing on the web),
 * and the bar thickens while pressed or focused. A focus ring surrounds the whole target.
 */
export interface VerticalDragHandleProps {
  /** Size in dp of the pane before the handle. */
  value: number;
  min?: number;
  max?: number;
  /** Keyboard step in dp. */
  step?: number;
  /** Length of the handle in dp. */
  length?: number;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
  /** Fires once when a drag ends. */
  onDragEnd?: (value: number) => void;
  /** Accessible name, for example "Resize list pane". Required. */
  accessibilityLabel: string;
  style?: object;
}

const styles = StyleSheet.create({
  root: {width: 48, alignItems: 'center', justifyContent: 'center'},
  ring: {position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderRadius: 24, borderWidth: 3},
});

/** While a drag runs on the web, stop the browser selecting the text the pointer sweeps over. A no-op on device. */
function lockSelection(on: boolean) {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.style.userSelect = on ? 'none' : '';
}

export function VerticalDragHandle({
  value, min = 0, max = 1000, step = 16, length = 48, disabled = false, onValueChange, onDragEnd, accessibilityLabel, style,
}: VerticalDragHandleProps) {
  const {colors, state} = useTheme();
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const live = React.useRef({value, min, max, step, disabled, onValueChange, onDragEnd});
  live.current = {value, min, max, step, disabled, onValueChange, onDragEnd};

  const node = React.useRef<React.ComponentRef<typeof View>>(null);
  const isRtl = () => isRtlElement(node.current, I18nManager.isRTL);

  const pan = React.useMemo(() => {
    let start = 0;
    let last = 0;
    let rtl = false;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !live.current.disabled,
      onMoveShouldSetPanResponder: () => !live.current.disabled,
      onPanResponderGrant: () => { rtl = isRtl(); start = live.current.value; last = start; setPressed(true); lockSelection(true); },
      onPanResponderMove: (_e, g: PanResponderGestureState) => {
        const s = live.current;
        last = dragValue(start, g.dx, rtl, s.min, s.max);
        s.onValueChange?.(last);
      },
      onPanResponderRelease: () => { setPressed(false); lockSelection(false); live.current.onDragEnd?.(last); },
      onPanResponderTerminate: () => { setPressed(false); lockSelection(false); live.current.onDragEnd?.(last); },
    });
  }, []);

  const onKeyDown = (e: {key: string; preventDefault?: () => void}) => {
    const s = live.current;
    const next = splitterKey(e.key, s.value, s.min, s.max, s.step, isRtl());
    if (next === null) return;
    e.preventDefault?.();
    if (next !== s.value) s.onValueChange?.(next);
  };

  const thick = pressed || focused;
  return (
    <View
      ref={node}
      {...pan.panHandlers}
      {...webProps({
        role: 'separator',
        tabIndex: disabled ? undefined : 0,
        'aria-orientation': 'vertical',
        'aria-label': accessibilityLabel,
        'aria-valuenow': value,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-disabled': disabled || undefined,
        onKeyDown: disabled ? undefined : onKeyDown,
        onFocus: () => setFocused(true),
        onBlur: () => setFocused(false),
      })}
      focusable={!disabled}
      accessibilityLabel={accessibilityLabel}
      style={[styles.root, {height: Math.max(48, length)}, webStyle({cursor: disabled ? 'default' : 'col-resize', touchAction: 'none'}), style]}>
      {focused ? <View pointerEvents="none" style={[styles.ring, {borderColor: colors.secondary}]} /> : null}
      {/* Disabled is the M3 content tone on the bar alone (#210), not a fade of the whole target. */}
      <View style={[
        {width: thick ? 12 : 4, height: length, borderRadius: 6, backgroundColor: pressed ? colors.primary : colors.outline},
        disabled ? {backgroundColor: colors.onSurface, opacity: state.disabledContent} : null,
      ]} />
    </View>
  );
}
