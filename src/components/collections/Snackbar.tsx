import React from 'react';
import {View, Text, Pressable, StyleSheet, Animated} from '../../rn';
import {shape} from '../../theme/tokens.js';
import {useOverlayMotion} from '../useOverlayMotion';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';

/**
 * Snackbar — a brief message at the edge of the screen, optionally with one action.
 *
 * The palette is the inverse pair, and that is the point of the component rather than a style choice:
 * a snackbar has to be readable over whatever it covers, so it stops participating in the surface ramp
 * and uses `inverseSurface`/`inverseOnSurface` instead. The action label takes `inversePrimary` for the
 * same reason — `primary` on an inverse surface is the one pairing M3 explicitly does not sanction.
 *
 * ONE action, never two. M3 allows a single action plus an optional close affordance, and the reason is
 * that a snackbar is transient: a second action creates a decision under a timer, which is a dialog's
 * job. `action` is therefore a label and a handler, not a node — the API refuses the shape rather than
 * documenting against it.
 *
 * Layout follows the two-line rule. A single line centres its action beside the text at 48dp; once the
 * text wraps the action drops to its own row and the container grows to 68dp, because a tall block of
 * text with a button pinned to its vertical centre reads as unrelated. The caller declares which case
 * it is with `multiline` — RN cannot measure whether the string wrapped, the same constraint `Dialog`
 * has with `stackedActions`.
 *
 * Timing is the caller's. No internal timer: an auto-dismiss that a screen reader cannot outrun is an
 * accessibility failure, and whether this message should persist is something only the caller knows.
 */
export interface SnackbarProps {
  open?: boolean;
  children?: React.ReactNode;
  action?: {label: string; onPress?: () => void} | undefined;
  showClose?: boolean;
  /** Accessible name of the close button. */
  closeLabel?: string;
  onDismiss?: () => void;
  multiline?: boolean;
  /** Sit in the layout rather than pinned to the bottom — for previews and embedded use. */
  inline?: boolean;
  style?: object;
}

const styles = StyleSheet.create({
  anchor: {position: 'absolute', left: 0, right: 0, bottom: 16, alignItems: 'center', paddingHorizontal: 16},
  surface: {width: '100%', maxWidth: 600, minWidth: 288, borderRadius: shape.extraSmall, paddingStart: 16, paddingEnd: 8, flexDirection: 'row', alignItems: 'center', gap: 8},
  single: {minHeight: 48},
  multi: {minHeight: 68, flexDirection: 'column', alignItems: 'stretch', paddingTop: 14, paddingBottom: 10},
  text: {flex: 1, paddingVertical: 12},
  trailing: {flexDirection: 'row', alignItems: 'center', gap: 4},
  multiTrailing: {flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 4},
  actionHit: {minHeight: 48, paddingHorizontal: 12, borderRadius: shape.extraSmall, justifyContent: 'center'},
  closeHit: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center'},
});

export function Snackbar({
  open = true, children: liveChildren, action: liveAction, showClose: liveShowClose = false, closeLabel = 'Close', onDismiss, multiline: liveMultiline = false, inline = false, style,
}: SnackbarProps) {
  const {colors, elevation, typescale} = useTheme();
  /* Callers clear the message and the action in the same render that closes the bar (`toast?.msg ?? ''`,
     the host's `current?.message`). Leaving, the bar keeps what it last showed while open, so the exit
     fades the message out instead of fading out an empty bar. */
  const last = React.useRef({children: liveChildren, action: liveAction, showClose: liveShowClose, multiline: liveMultiline});
  if (open) last.current = {children: liveChildren, action: liveAction, showClose: liveShowClose, multiline: liveMultiline};
  const {children, action, showClose, multiline} = last.current;
  /* The live region must exist BEFORE its text arrives, or screen readers skip the announcement: an
     element that mounts already holding its message is not a change. Closed, the same node stays as an
     empty status region. */
  const {mounted, rise} = useOverlayMotion(open);
  if (!mounted) return <View role="status" accessibilityLiveRegion="polite" style={inline ? null : styles.anchor} pointerEvents="none" />;

  const trailing = (action || showClose) ? (
    <View style={multiline ? styles.multiTrailing : styles.trailing}>
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={styles.actionHit}>
          <Text style={[typescale.labelLarge, {color: colors.inversePrimary}]}>{action.label}</Text>
        </Pressable>
      ) : null}
      {showClose ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={styles.closeHit}>
          <Icon name="close" color={colors.inverseOnSurface} />
        </Pressable>
      ) : null}
    </View>
  ) : null;

  return (
    <View role="status" accessibilityLiveRegion="polite" style={inline ? null : styles.anchor} pointerEvents={open ? 'box-none' : 'none'}>
      <Animated.View
        style={[
          styles.surface,
          multiline ? styles.multi : styles.single,
          {backgroundColor: colors.inverseSurface},
          elevation.level3,
          rise(16),
          style,
        ]}>
        {typeof children === 'string' ? (
          <Text style={[typescale.bodyMedium, styles.text, {color: colors.inverseOnSurface}]}>{children}</Text>
        ) : (
          <View style={styles.text}>{children}</View>
        )}
        {trailing}
      </Animated.View>
    </View>
  );
}
