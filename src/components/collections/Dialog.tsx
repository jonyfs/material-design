import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, Animated, useModalFocus, useWindowDimensions} from '../../rn';
import {useOverlayMotion} from '../useOverlayMotion';
import {useDismissOnBack} from '../useDismissOnBack';
import {ModalFocusRing} from '../ModalFocusRing';
import {useTheme} from '../../theme/ThemeContext';
import {dialogMaxHeight} from './dialogSizing';
import {useScrollableBody} from '../useScrollableBody';
import {webProps} from '../../webStyle';
import {dialogRole, scrimA11y, scrimWebProps, describedBy} from './dialogA11y';
import type {DialogRole} from './dialogA11y';

/**
 * Dialog — a centred surface over a scrim, with optional icon, headline, body and an action row.
 *
 * This component renders the scrim and the surface, but NOT via a native Modal — it is an absolutely
 * filled overlay so it works identically in the browser preview and on device without pulling in
 * Modal's platform quirks. `onDismiss` is wired to the scrim, Escape on the web, Android's hardware back
 * and VoiceOver's escape gesture. To escape a clipping parent, wrap the tree in `<Modal transparent>` and
 * pass the same handler as its `onRequestClose`: a native Modal takes the back button for itself.
 *
 * The action row is right-aligned and horizontal. When two long labels would collide it should stack
 * — that is a measured decision the caller makes with `stackedActions`, because RN cannot query
 * whether the text fits the way a container query could.
 */
export interface DialogProps {
  open?: boolean;
  icon?: React.ReactNode;
  headline?: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  stackedActions?: boolean;
  onDismiss?: () => void;
  /** Accessible name of the scrollable body when it overflows. Defaults to the headline. */
  bodyLabel?: string;
  /** `alertdialog` for a destructive or urgent confirmation that needs an answer; `dialog` (default) otherwise. */
  role?: DialogRole;
  /** Names the scrim as a dismiss button for assistive technology. Without it the scrim stays hidden from it. */
  dismissLabel?: string;
  /** The control that receives focus on open, for example the safest action of a destructive confirmation. Defaults to the first focusable element. */
  initialFocusRef?: {current: any};
  style?: object;
}

const styles = StyleSheet.create({
  scrim: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24},
  surface: {width: '100%', maxWidth: 560, minWidth: 280, padding: 24},
  headline: {marginBottom: 16},
  body: {flexShrink: 1, minHeight: 0},
  actions: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 24},
});

let dialogUid = 0;

export function Dialog({open = false, icon, headline, children, actions, stackedActions = false, onDismiss, bodyLabel, role, dismissLabel, initialFocusRef, style}: DialogProps) {
  const {colors, elevation, shape, typescale} = useTheme();
  const surface = React.useRef(null);
  const {height: windowHeight} = useWindowDimensions();
  const bodyProps = useScrollableBody(bodyLabel ?? headline ?? 'Dialog content');
  const uid = React.useMemo(() => ++dialogUid, []);
  const hid = 'md-dialog-' + uid;
  const bid = hid + '-body';
  /* Was `role="alert"` with no modal behaviour: focus stayed behind the scrim, Tab walked the page
     underneath and the scrim's "Dismiss" was the first tab stop. Now a dialog: focus moves in, Tab is
     trapped, Escape dismisses, and focus returns to the control that opened it. */
  const {mounted, fade, rise} = useOverlayMotion(open);
  useModalFocus(open, {ref: surface, onDismiss, initialFocusRef, mounted});
  useDismissOnBack(open, onDismiss);
  const scrim = scrimA11y(dismissLabel);
  if (!mounted) return null;
  return (
    <View style={styles.scrim} pointerEvents={open ? undefined : 'none'} {...webProps(open ? {} : {'aria-hidden': true})}>
      {/* The scrim is a pointer target only — invisible to the keyboard and to assistive tech. */}
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
      <Pressable style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim, opacity: 0.32}]} onPress={onDismiss}
        accessibilityElementsHidden={scrim.hidden} accessibilityRole={scrim.accessibilityRole}
        accessibilityLabel={scrim.accessibilityLabel} tabIndex={-1}
        /* react-native-web 0.21 drops accessibilityElementsHidden, so the web gets aria-hidden itself. */
        {...webProps(scrimWebProps(dismissLabel))} />
      </Animated.View>
      <Animated.View
        ref={surface}
        accessibilityRole={dialogRole(role) as any}
        {...webProps({role: dialogRole(role), 'aria-modal': open ? true : undefined})}
        accessibilityViewIsModal={open}
        /* iOS VoiceOver's escape gesture dismisses the dialog, as the scrim and Android's back do. */
        onAccessibilityEscape={open ? onDismiss : undefined}
        aria-labelledby={headline ? hid : undefined}
        aria-describedby={describedBy({role, textBody: typeof children === 'string', hasBody: children != null, id: bid})}
        style={[styles.surface, {borderRadius: shape.extraLarge, maxHeight: dialogMaxHeight(windowHeight), backgroundColor: colors.surfaceContainerHigh}, elevation.level3, rise(24), style]}>
        {icon ? <View style={{alignItems: 'center', marginBottom: 16}}>{icon}</View> : null}
        {headline ? (
          <Text nativeID={hid} style={[typescale.headlineSmall, styles.headline, {color: colors.onSurface, textAlign: icon ? 'center' : undefined}]}>
            {headline}
          </Text>
        ) : null}
        {/* The body scrolls inside the surface so a long message or form never pushes the action row off
            screen; headline and actions stay pinned. */}
        <ScrollView nativeID={bid} style={styles.body} {...bodyProps}>
          {typeof children === 'string'
            ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{children}</Text>
            : children}
        </ScrollView>
        {actions ? (
          <View style={[styles.actions, stackedActions ? {flexDirection: 'column', alignItems: 'stretch'} : null]}>
            {actions}
          </View>
        ) : null}
        <ModalFocusRing radius={shape.extraLarge} />
      </Animated.View>
    </View>
  );
}
