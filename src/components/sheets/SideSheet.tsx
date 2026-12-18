import React from 'react';
import {webProps} from '../../webStyle';
import {View, Text, Pressable, ScrollView, StyleSheet, Animated, I18nManager, useModalFocus} from '../../rn';
import {shape} from '../../theme/tokens.js';
import {useOverlayMotion} from '../useOverlayMotion';
import {useScrollableBody} from '../useScrollableBody';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * Side sheet — standard and modal, anchored to the inline end.
 *
 * The same standard/modal split as the bottom sheet, for the same reason, but the size rule is
 * different and is the part worth stating: a side sheet takes 256–400dp and is a companion to the
 * content, not a replacement for it. Past 400 it stops reading as a sheet and becomes a second pane,
 * which is a list-detail layout and should be built as one — the adaptive layout, not a very wide
 * sheet. Below 256 the content it holds cannot be laid out.
 *
 * On compact widths this component is the wrong choice entirely. M3 replaces a side sheet with a
 * bottom sheet under 600dp, because a 256dp panel on a 360dp screen leaves nothing behind it; that
 * substitution belongs to the caller's window-size logic, so this component does not attempt it and
 * does not pretend the choice was made for you.
 *
 * Corners are inline-start only, mirroring the bottom sheet's top-only rule: an edge-anchored surface
 * rounds the edges it does not touch.
 */
export interface SideSheetProps {
  open?: boolean;
  variant?: 'standard' | 'modal';
  /** 256–400dp is the M3 range; wider means you want a list-detail pane instead. */
  width?: number;
  headline?: string;
  children?: React.ReactNode;
  /** Action row pinned below a divider at the bottom of the sheet. */
  actions?: React.ReactNode;
  onDismiss?: () => void;
  /** Accessible name of the close button. */
  closeLabel?: string;
  style?: object;
}

const styles = StyleSheet.create({
  scrim: {position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', justifyContent: 'flex-end'},
  anchor: {position: 'absolute', end: 0, top: 0, bottom: 0},
  /* `alignSelf: 'stretch'` and NOT `flex: 1`. The surface is placed in two containers with different
     main axes: modal makes it a child of `scrim` (flexDirection: 'row'), standard a child of `anchor`
     (default column). Under `flex: 1` the modal branch read that as grow-along-X, grow beat the
     `width: w` in the same style array, and the sheet filled the row — a modal passed `width: 260`
     measured 425px, the full container, while the standard branch passed `width: 900` correctly
     clamped to 400. The clamp was computed right and then overridden by the layout on one path only.
     Stretch fills the cross axis on both axes without touching the main one, so `width` stays
     authoritative either way. */
  surface: {alignSelf: 'stretch', flexGrow: 0, flexShrink: 0, borderTopStartRadius: shape.extraLarge, borderBottomStartRadius: shape.extraLarge, overflow: 'hidden'},
  header: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: 24, paddingEnd: 8, minHeight: 72},
  headline: {flex: 1},
  closeHit: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center'},
  body: {paddingHorizontal: 24, paddingBottom: 24},
  footer: {borderTopWidth: 1, padding: 24, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8},
});

export function SideSheet({
  open = false, variant = 'modal', width = 320, headline, children, actions, onDismiss, closeLabel = 'Close panel', style,
}: SideSheetProps) {
  const {colors, elevation, typescale} = useTheme();
  const surface = React.useRef(null);
  const modal = variant === 'modal';
  const {mounted, fade, slideX} = useOverlayMotion(open);
  useModalFocus(open && modal, {ref: surface, onDismiss, mounted});
  const bodyProps = useScrollableBody(headline ?? 'Side sheet content');
  /* The sheet is anchored to the inline end, so it slides in from there: right in LTR, left in RTL. On the
     web the direction is read from the laid-out surface (a `direction: rtl` frame does not touch
     `I18nManager`); on device `I18nManager.isRTL` is the layout direction. */
  const [rtl, setRtl] = React.useState<boolean>(I18nManager.isRTL);
  React.useLayoutEffect(() => {
    const el: any = surface.current;
    if (typeof getComputedStyle === 'function' && el && el.nodeType === 1) setRtl(getComputedStyle(el).direction === 'rtl');
  }, [mounted]);
  if (!mounted) return null;
  const w = Math.max(256, Math.min(400, width));

  const sheet = (
    <Animated.View
      ref={surface}
      accessibilityRole={modal ? 'dialog' : undefined}
      accessibilityViewIsModal={(modal && open) || undefined}
      accessibilityLabel={headline || undefined}
      /* Web: a click on the sheet's own text focuses the surface instead of dropping focus to the page body, so Tab
         and Escape still reach the modal's trap (#227). Programmatic only (-1): never a Tab stop. */
      {...webProps(modal ? {tabIndex: -1} : {})}
      /* iOS VoiceOver's escape gesture dismisses a modal sheet, as the close button and the scrim do. */
      onAccessibilityEscape={modal ? onDismiss : undefined}
      style={[
        styles.surface,
        {backgroundColor: colors.surfaceContainerLow, width: w},
        modal ? elevation.level1 : null,
        slideX(rtl ? -w : w),
        style,
      ]}>
      {headline || modal ? (
        <View style={styles.header}>
          <Text accessibilityRole={headline ? 'header' : undefined} style={[typescale.titleLarge, styles.headline, {color: colors.onSurface}]}>{headline}</Text>
          {modal ? (
            <Pressable onPress={onDismiss} accessibilityRole="button" accessibilityLabel={closeLabel} style={styles.closeHit}>
              <Text aria-hidden style={{fontFamily: 'Material Symbols Outlined', color: colors.onSurfaceVariant, fontSize: 24, lineHeight: 24}}>close</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <ScrollView contentContainerStyle={styles.body} {...bodyProps}>{children}</ScrollView>
      {actions ? (
        <View style={[styles.footer, {borderTopColor: colors.outlineVariant}]}>{actions}</View>
      ) : null}
    </Animated.View>
  );

  if (!modal) return <View style={styles.anchor}>{sheet}</View>;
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
