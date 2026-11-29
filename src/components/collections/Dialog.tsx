import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, useModalFocus, useWindowDimensions} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {dialogMaxHeight} from './dialogSizing';

/**
 * Dialog — a centred surface over a scrim, with optional icon, headline, body and an action row.
 *
 * This component renders the scrim and the surface, but NOT via a native Modal — it is an absolutely
 * filled overlay so it works identically in the browser preview and on device without pulling in
 * Modal's platform quirks. In a real app wrap the returned tree in `<Modal transparent>` so it
 * escapes the parent and traps the back button; the `onDismiss` prop is already wired to the scrim.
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
  style?: object;
}

const styles = StyleSheet.create({
  scrim: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24},
  surface: {width: '100%', maxWidth: 560, minWidth: 280, borderRadius: 28, padding: 24},
  headline: {marginBottom: 16},
  body: {flexShrink: 1, minHeight: 0},
  actions: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 24},
});

let dialogUid = 0;

export function Dialog({open = false, icon, headline, children, actions, stackedActions = false, onDismiss, bodyLabel, style}: DialogProps) {
  const {colors, elevation, typescale} = useTheme();
  const surface = React.useRef(null);
  const {height: windowHeight} = useWindowDimensions();
  const [box, setBox] = React.useState({view: 0, content: 0});
  const scrolls = box.content > box.view + 1;
  const hid = React.useMemo(() => 'md-dialog-' + ++dialogUid, []);
  /* Was `role="alert"` with no modal behaviour: focus stayed behind the scrim, Tab walked the page
     underneath and the scrim's "Dismiss" was the first tab stop. Now a dialog: focus moves in, Tab is
     trapped, Escape dismisses, and focus returns to the control that opened it. */
  useModalFocus(open, {ref: surface, onDismiss});
  if (!open) return null;
  return (
    <View style={styles.scrim}>
      {/* The scrim is a pointer target only — invisible to the keyboard and to assistive tech. */}
      <Pressable style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim, opacity: 0.32}]} onPress={onDismiss}
        accessibilityElementsHidden tabIndex={-1} />
      <View
        ref={surface}
        accessibilityRole={'dialog' as any}
        accessibilityViewIsModal
        aria-labelledby={headline ? hid : undefined}
        style={[styles.surface, {maxHeight: dialogMaxHeight(windowHeight), backgroundColor: colors.surfaceContainerHigh}, elevation.level3, style]}>
        {icon ? <View style={{alignItems: 'center', marginBottom: 16}}>{icon}</View> : null}
        {headline ? (
          <Text nativeID={hid} style={[typescale.headlineSmall, styles.headline, {color: colors.onSurface, textAlign: icon ? 'center' : undefined}]}>
            {headline}
          </Text>
        ) : null}
        {/* The body scrolls inside the surface so a long message or form never pushes the action row off
            screen; headline and actions stay pinned. */}
        {/* A region that scrolls must be reachable by keyboard (axe scrollable-region-focusable), and a
            focusable region needs a name; both only while the content really overflows. */}
        <ScrollView
          style={styles.body}
          onLayout={(e) => { const h = e.nativeEvent.layout.height; setBox((b) => (b.view === h ? b : {...b, view: h})); }}
          onContentSizeChange={(_w, h) => setBox((b) => (b.content === h ? b : {...b, content: h}))}
          {...(scrolls ? {tabIndex: 0, accessibilityRole: 'region' as any, accessibilityLabel: bodyLabel ?? headline ?? 'Dialog content'} : null)}>
          {typeof children === 'string'
            ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{children}</Text>
            : children}
        </ScrollView>
        {actions ? (
          <View style={[styles.actions, stackedActions ? {flexDirection: 'column', alignItems: 'stretch'} : null]}>
            {actions}
          </View>
        ) : null}
      </View>
    </View>
  );
}
