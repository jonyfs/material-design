import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, ScrollView, StyleSheet, Animated, useModalFocus} from '../../rn';
import {ModalFocusRing} from '../ModalFocusRing';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {useDismissOnBack} from '../useDismissOnBack';
import {useOverlayMotion} from '../useOverlayMotion';
import {useScrollableBody} from '../useScrollableBody';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * Bottom sheet — standard and modal.
 *
 * The variants differ in one thing that changes everything else: whether the content behind stays
 * usable. STANDARD coexists with the page — no scrim, no dismiss, and it must not contain the only
 * route to anything, because nothing forces the user to look at it. MODAL blocks: scrim, dismiss on
 * scrim press, and it owns focus while open. Rendering a modal sheet without a scrim is the common
 * mistake and produces a sheet that looks blocking and is not.
 *
 * The drag handle is not decoration and not automatic. It is the affordance that says the height can
 * change, so it appears only when `onHeightChange` is wired — a handle on a fixed-height sheet is a
 * control that does nothing, and this library has fixed four of those. Dragging itself needs a gesture
 * responder the browser shim does not implement, so the handle is a `button` that reports intent and
 * the caller owns the height. Honest about the seam rather than pretending to drag.
 *
 * Corners are top-only at `extra-large`. A sheet anchored to an edge has no bottom corners to round,
 * and rounding them is what makes it read as a floating card that happens to be near the bottom.
 */
export interface BottomSheetProps {
  open?: boolean;
  variant?: 'standard' | 'modal';
  /** Shows the drag handle and receives 'expand' | 'collapse'. Omit and no handle renders. */
  onHeightChange?: (intent: 'expand' | 'collapse') => void;
  children?: React.ReactNode;
  /** Optional sticky header row above the scrolling content. */
  header?: React.ReactNode;
  height?: number | string;
  /** Accessible name of the drag handle. */
  handleLabel?: string;
  /** Name of the modal dialog when the header is not text (a text header names it). */
  accessibilityLabel?: string;
  onDismiss?: () => void;
  style?: object;
}

const styles = StyleSheet.create({
  scrim: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end'},
  anchor: {position: 'absolute', left: 0, right: 0, bottom: 0},
  surface: {overflow: 'hidden'},
  /* A real 48dp row in the flow (the M3 minimum target), bar centred: no overlap with the content and no reach outside the sheet. */
  handleHit: {height: 48, alignItems: 'center', justifyContent: 'center'},
  /* The state layer and focus ring sit on this pill: 24dp plus the 5dp ring on each side fits the 48dp row, so the sheet's edge does not clip it. */
  handlePill: {width: 64, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center'},
  handle: {width: 32, height: 4, borderRadius: 2},
  header: {paddingHorizontal: 24, paddingBottom: 8},
  body: {paddingHorizontal: 24, paddingBottom: 24},
});

export function BottomSheet({
  open = false, variant = 'modal', onHeightChange, children, header, height, handleLabel = 'Adjust sheet height', accessibilityLabel, onDismiss, style,
}: BottomSheetProps) {
  const {colors, elevation, shape, typescale} = useTheme();
  const surface = React.useRef(null);
  const [expanded, setExpanded] = React.useState(false);
  const modal = variant === 'modal';
  const {mounted, fade, rise} = useOverlayMotion(open);
  useModalFocus(open && modal, {ref: surface, onDismiss, mounted});
  useDismissOnBack(open && modal, onDismiss);
  const bodyProps = useScrollableBody(typeof header === 'string' ? header : 'Bottom sheet content');
  if (!mounted) return null;

  const corners = {borderTopLeftRadius: shape.extraLarge, borderTopRightRadius: shape.extraLarge};
  const sheet = (
    <Animated.View
      ref={surface}
      accessibilityRole={modal ? 'dialog' : undefined}
      accessibilityViewIsModal={(modal && open) || undefined}
      accessibilityLabel={typeof header === 'string' ? header : accessibilityLabel}
      /* iOS VoiceOver's escape gesture dismisses a modal sheet, as the scrim and Android's back do. */
      onAccessibilityEscape={modal && open ? onDismiss : undefined}
      style={[
        styles.surface,
        {backgroundColor: colors.surfaceContainerLow, height, maxHeight: '92%', ...corners},
        elevation.level1,
        rise(48),
        style,
      ]}>
      {onHeightChange ? (
        <Pressable
          onPress={() => { const next = expanded ? 'collapse' : 'expand'; setExpanded(!expanded); onHeightChange(next); }}
          accessibilityRole="button"
          accessibilityState={{expanded}}
          {...webProps(webAria({expanded}))}
          accessibilityLabel={handleLabel}
          style={styles.handleHit}>
          {({pressed, hovered, focused}: PressState) => (
            <View style={styles.handlePill}>
              <StateLayer color={colors.onSurfaceVariant} radius={12} pressed={pressed} hovered={hovered} focused={focused} />
              <View style={[styles.handle, {backgroundColor: colors.outlineVariant}]} />
            </View>
          )}
        </Pressable>
      ) : (
        <View style={{height: 16}} />
      )}
      {header ? (
        <View style={styles.header}>
          {typeof header === 'string'
            /* Level 2: without one react-native-web renders an h1, a second top-level heading inside the page (#338). */
            ? <Text accessibilityRole="header" {...webProps({'aria-level': 2})} style={[typescale.titleLarge, {color: colors.onSurface}]}>{header}</Text>
            : header}
        </View>
      ) : null}
      <ScrollView contentContainerStyle={styles.body} {...bodyProps}>{children}</ScrollView>
      {modal ? <ModalFocusRing radius={0} corners={[corners, style]} /> : null}
    </Animated.View>
  );

  /* Leaving, a standard sheet takes no press either, so its action cannot run twice. */
  if (!modal) return <View style={styles.anchor} pointerEvents={open ? undefined : 'none'}>{sheet}</View>;
  /* Leaving, the whole overlay is inert and hidden from assistive tech: no second press reaches an action
     or the scrim during the exit, and the surface no longer claims to be modal. */
  return (
    <View style={styles.scrim} pointerEvents={open ? undefined : 'none'} {...webProps(open ? {} : {'aria-hidden': true})}>
      <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, fade]}>
        <Pressable style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim, opacity: 0.32}]} onPress={onDismiss}
          accessibilityElementsHidden tabIndex={-1} />
      </Animated.View>
      {sheet}
    </View>
  );
}
