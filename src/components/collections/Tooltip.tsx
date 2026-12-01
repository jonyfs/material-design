import React from 'react';
import {View, Text, Pressable, StyleSheet, Animated} from '../../rn';
import {shape} from '../../theme/tokens.js';
import {useOverlayMotion} from '../useOverlayMotion';
import {useTheme} from '../../theme/ThemeProvider';
import {webProps} from '../../webStyle';
import {CLOSED, tooltipReduce, isOpen} from './tooltipCore.js';

/**
 * Tooltip — plain and rich.
 *
 * The two variants are different components wearing one name, and M3 keeps them together because the
 * choice between them is a content decision. PLAIN identifies an element in a few words: inverse
 * palette, one line, no interaction, and it must not carry anything a user needs to reach, because it
 * dismisses on the pointer leaving. RICH explains: surface palette, optional subhead and action links,
 * and it stays until dismissed precisely so those links are reachable.
 *
 * That difference drives the a11y wiring rather than the styling. A plain tooltip is `role="tooltip"`
 * and is referenced by the trigger's `accessibilityDescribedBy` — it describes, it is not a target. A
 * rich tooltip contains focusable children, so it is a `dialog`: reachable, dismissable, and announced
 * as its own region. Giving a rich tooltip `role="tooltip"` hides its actions from assistive tech,
 * which is the failure this split exists to prevent.
 *
 * Positioning is the caller's. This renders the bubble and an optional caret; where it sits relative to
 * its trigger needs a measured rect, and a component that guesses produces tooltips off the edge of the
 * screen. `placement` only points the caret and applies the 8dp offset in that direction.
 */
export interface TooltipProps {
  open?: boolean;
  variant?: 'plain' | 'rich';
  /** Rich only — a short title above the body. */
  subhead?: string;
  children?: React.ReactNode;
  /** Rich only — up to two text actions; a plain tooltip cannot hold anything reachable. */
  actions?: {label: string; onPress?: () => void}[];
  placement?: 'top' | 'bottom' | 'left' | 'right';
  onDismiss?: () => void;
  /** DOM id the trigger's `aria-describedby` points at; `useTooltipTrigger` returns the pair. */
  id?: string;
  style?: object;
}

let tipUid = 0;

/**
 * Wires a trigger to a tooltip: hover, keyboard focus and long press open it, Escape closes it, and the
 * trigger gets `aria-describedby` pointing at the tooltip. Spread `triggerProps` on a `Pressable` (or any
 * element that takes these handlers) and render `<Tooltip open={open} id={tooltipId} />`. Only a plain
 * tooltip is described this way; a rich one is a dialog the trigger controls.
 */
export function useTooltipTrigger() {
  const [state, setState] = React.useState<{hover: boolean; focus: boolean; press: boolean}>(CLOSED);
  const tooltipId = React.useMemo(() => `md-tooltip-${++tipUid}`, []);
  const send = (event: string) => setState((s) => tooltipReduce(s, event));
  const open = isOpen(state);
  const triggerProps = {
    onHoverIn: () => send('hoverIn'),
    onHoverOut: () => send('hoverOut'),
    onFocus: () => send('focus'),
    onBlur: () => send('blur'),
    onLongPress: () => send('longPress'),
    onPressOut: () => send('pressOut'),
    onKeyDown: (e: {key?: string; nativeEvent?: {key?: string}}) => {
      if ((e.key ?? e.nativeEvent?.key) === 'Escape') send('escape');
    },
    ...webProps({'aria-describedby': open ? tooltipId : undefined}),
  };
  return {open, tooltipId, triggerProps, dismiss: () => send('escape')};
}

const OFFSET = {top: {marginBottom: 8}, bottom: {marginTop: 8}, left: {marginRight: 8}, right: {marginLeft: 8}};

const styles = StyleSheet.create({
  plain: {minHeight: 24, maxWidth: 200, borderRadius: shape.extraSmall, paddingHorizontal: 8, justifyContent: 'center'},
  rich: {maxWidth: 320, minWidth: 200, borderRadius: shape.medium, padding: 16},
  subhead: {marginBottom: 4},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginStart: -12},
  actionHit: {minHeight: 48, paddingHorizontal: 12, borderRadius: shape.extraSmall, justifyContent: 'center'},
});

export function Tooltip({
  open = true, variant = 'plain', subhead, children, actions, placement = 'top', onDismiss, id, style,
}: TooltipProps) {
  const {colors, elevation, typescale} = useTheme();
  const {mounted, fade} = useOverlayMotion(open, 'hint');
  if (!mounted) return null;
  const offset = OFFSET[placement];

  if (variant === 'plain') {
    return (
      <Animated.View
        accessibilityRole="tooltip"
        {...webProps({id})}
        style={[styles.plain, offset, {backgroundColor: colors.inverseSurface}, fade, style]}>
        {/* No clamp: a plain tooltip is content-sized, so the ellipsis could only fire on text that
            fits. M3 caps plain tooltips at a short phrase by contract — if the string is long enough
            to need truncating, the right component is the rich variant. */}
        <Text style={[typescale.bodySmall, {color: colors.inverseOnSurface}]}>
          {children}
        </Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      accessibilityRole="dialog"
      accessibilityLabel={subhead || undefined}
      style={[styles.rich, offset, {backgroundColor: colors.surfaceContainer}, elevation.level2, fade, style]}>
      {subhead ? (
        <Text style={[typescale.titleSmall, styles.subhead, {color: colors.onSurfaceVariant}]}>{subhead}</Text>
      ) : null}
      {typeof children === 'string' ? (
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{children}</Text>
      ) : children}
      {actions && actions.length ? (
        <View style={styles.actions}>
          {actions.slice(0, 2).map((a) => (
            <Pressable
              key={a.label}
              onPress={a.onPress || onDismiss}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              style={styles.actionHit}>
              <Text style={[typescale.labelLarge, {color: colors.primary}]}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
}
