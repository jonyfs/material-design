import React from 'react';
import {View, Text, Pressable, StyleSheet, Animated} from '../../rn';
import {outsideGroup} from '../buttons/groupItem';
import {useOverlayMotion} from '../useOverlayMotion';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {CLOSED, tooltipReduce, isOpen} from './tooltipCore.js';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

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
 * Positioning is the caller's. This renders the bubble only (no caret); where it sits relative to its
 * trigger needs a measured rect, and a component that guesses produces tooltips off the edge of the
 * screen. `placement` only applies the 8dp offset on the side facing the trigger.
 */
export interface TooltipProps {
  open?: boolean;
  variant?: 'plain' | 'rich';
  /** Rich only — a short title above the body. */
  subhead?: string;
  /** Names the rich tooltip's dialog. Defaults to `subhead`; pass one when there is no subhead. */
  accessibilityLabel?: string;
  children?: React.ReactNode;
  /** Rich only — up to two text actions; a plain tooltip cannot hold anything reachable. */
  actions?: {label: string; onPress?: () => void}[];
  placement?: 'top' | 'bottom' | 'left' | 'right';
  onDismiss?: () => void;
  /** DOM id the trigger's `aria-describedby` points at; `useTooltipTrigger` returns the pair. */
  id?: string;
  /** Pointer entered / left the tooltip itself; `useTooltipTrigger().contentProps` wires these so the tooltip is hoverable. */
  onHoverIn?: () => void;
  onHoverOut?: () => void;
  /** Keyboard focus entered / left a rich tooltip's actions (web); `contentProps` wires these so Tab can reach them. */
  onFocusIn?: () => void;
  onFocusOut?: (e?: unknown) => void;
  style?: object;
}

type TriggerHandlers = {
  onHoverIn?: (e?: unknown) => void;
  onHoverOut?: (e?: unknown) => void;
  onFocus?: (e?: unknown) => void;
  onBlur?: (e?: unknown) => void;
  onLongPress?: (e?: unknown) => void;
  onPressIn?: (e?: unknown) => void;
  onPressOut?: (e?: unknown) => void;
  onKeyDown?: (e: {key?: string; nativeEvent?: {key?: string}}) => void;
};

/**
 * Wires a trigger to a tooltip: hover, keyboard focus and long press open it, Escape closes it, and the
 * trigger gets `aria-describedby` pointing at the tooltip. Spread `triggerProps` on a `Pressable` (or any
 * element that takes these handlers) and render `<Tooltip open={open} id={tooltipId} {...contentProps} />`.
 * The trigger's `aria-describedby` points at `id` for both variants: a plain tooltip is `role="tooltip"`, a rich
 * one is a `dialog` with the same id, so the reference always resolves.
 *
 * - Hoverable (WCAG 1.4.13): `contentProps` tracks the pointer over the tooltip, so it stays open while
 *   the pointer moves from the trigger onto it.
 * - Dismissable: while it is shown, Escape closes it from anywhere on the page (web), not only from the
 *   trigger.
 * - Touch: a long press keeps it open after the finger lifts. It closes on the next press of the trigger,
 *   a tap elsewhere (web only), blur, Escape or `dismiss()`. On device there is no tap-elsewhere dismissal:
 *   the hook cannot see touches that land outside its trigger without a full-screen backdrop that would
 *   swallow the tap meant for another control, so the supported native paths are the trigger's next press,
 *   blur, a hardware-keyboard Escape and `dismiss()` (wire it to your own scrim or navigation event if the
 *   screen needs a tap-away).
 * - If the trigger has handlers of its own, pass them to `getTriggerProps(own)`: the caller's handler
 *   runs first, then the tooltip's. Spreading `triggerProps` and then writing your own handler would
 *   replace the tooltip's.
 */
/** Is the element receiving focus (a focus event's `relatedTarget`) inside the tooltip with this DOM id? Web only. */
function focusMovesInto(e: unknown, id: string): boolean {
  if (typeof document === 'undefined') return false;
  const ev = e as {relatedTarget?: unknown; nativeEvent?: {relatedTarget?: unknown}} | undefined;
  const to = (ev?.relatedTarget ?? ev?.nativeEvent?.relatedTarget) as Node | null | undefined;
  const tip = document.getElementById(id);
  return !!(tip && to && tip.contains(to));
}

export function useTooltipTrigger() {
  const [state, setState] = React.useState<{hover: boolean; focus: boolean; press: boolean; content: boolean; within: boolean}>(CLOSED);
  const tooltipId = `md-tooltip-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const send = (event: string) => setState((s) => tooltipReduce(s, event));
  const open = isOpen(state);
  /* The trigger's DOM node, from its last focus. Closing the tooltip while focus is on one of its actions would
     unmount that action under the focus, so focus goes back to the trigger first (web). */
  const triggerNode = React.useRef<{focus?: () => void} | null>(null);
  const returnFocus = () => {
    if (typeof document === 'undefined') return;
    const tip = document.getElementById(tooltipId);
    if (tip && document.activeElement && tip.contains(document.activeElement)) triggerNode.current?.focus?.();
  };
  const close = () => {
    returnFocus();
    setState((s) => tooltipReduce(s, 'escape'));
  };

  React.useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const onDown = () => setState((s) => tooltipReduce(s, 'outside'));
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const getTriggerProps = (own: TriggerHandlers = {}) => {
    const both = (mine: ((e?: unknown) => void) | undefined, event: string) =>
      (e?: unknown) => { mine?.(e); send(event); };
    return {
      ...own,
      onHoverIn: both(own.onHoverIn, 'hoverIn'),
      onHoverOut: both(own.onHoverOut, 'hoverOut'),
      onFocus: (e?: unknown) => {
        const ev = e as {currentTarget?: unknown; nativeEvent?: {target?: unknown}} | undefined;
        triggerNode.current = (ev?.currentTarget ?? ev?.nativeEvent?.target ?? null) as {focus?: () => void} | null;
        own.onFocus?.(e);
        send('focus');
      },
      /* Tab from the trigger into a rich tooltip's action blurs the trigger; that must not close the tooltip,
         or the action unmounts under the focus and the keyboard user lands on the body. */
      onBlur: (e?: unknown) => { own.onBlur?.(e); send(focusMovesInto(e, tooltipId) ? 'focusToContent' : 'blur'); },
      onLongPress: both(own.onLongPress, 'longPress'),
      onPressIn: both(own.onPressIn, 'pressIn'),
      // Releasing after a long press keeps the tooltip open (touch); see the reducer.
      onPressOut: own.onPressOut,
      onKeyDown: (e: {key?: string; nativeEvent?: {key?: string}}) => {
        own.onKeyDown?.(e);
        if ((e.key ?? e.nativeEvent?.key) === 'Escape') send('escape');
      },
      ...webProps({'aria-describedby': open ? tooltipId : undefined}),
    };
  };
  const contentProps = {
    onHoverIn: () => send('contentIn'),
    onHoverOut: () => send('contentOut'),
    onFocusIn: () => send('contentFocus'),
    /* Moving between the two actions stays inside; anywhere else (including back to the trigger, which then opens it by focus) leaves. */
    onFocusOut: (e?: unknown) => { if (!focusMovesInto(e, tooltipId)) send('contentBlur'); },
  };
  return {open, tooltipId, triggerProps: getTriggerProps(), getTriggerProps, contentProps, dismiss: close};
}

/* The 8dp gap is padding on an outer, transparent wrapper (not margin) so it belongs to the tooltip's hover area: the pointer crossing the gap from the trigger is still over the tooltip (WCAG 1.4.13 hoverable). */
const OFFSET = {top: {paddingBottom: 8}, bottom: {paddingTop: 8}, left: {paddingRight: 8}, right: {paddingLeft: 8}};

const styles = StyleSheet.create({
  plain: {minHeight: 24, maxWidth: 200, paddingHorizontal: 8, justifyContent: 'center'},
  rich: {maxWidth: 320, minWidth: 200, padding: 16},
  subhead: {marginBottom: 4},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, marginStart: -12},
  actionHit: {minHeight: 48, paddingHorizontal: 12, justifyContent: 'center'},
});

export function Tooltip({
  open = true, variant = 'plain', subhead, children, actions, placement = 'top', onDismiss, id, onHoverIn, onHoverOut, onFocusIn, onFocusOut, style, accessibilityLabel,
}: TooltipProps) {
  const {colors, elevation, shape, typescale} = useTheme();
  const {mounted, fade} = useOverlayMotion(open, 'hint');
  /* Removing a focused element fires no blur. If the rich content leaves the tree (the caller unmounts it, or it
     stops rendering) while one of its actions has focus, report the focus as gone, or the trigger hook keeps
     `within` set and the tooltip open with nothing on screen (#338). */
  const focusInside = React.useRef(false);
  const focusOut = React.useRef(onFocusOut);
  focusOut.current = onFocusOut;
  React.useEffect(() => () => {
    if (!focusInside.current) return;
    focusInside.current = false;
    focusOut.current?.();
  }, [mounted, variant]);
  if (!mounted) return null;
  const offset = OFFSET[placement];
  const hover = webProps({onMouseEnter: onHoverIn, onMouseLeave: onHoverOut});

  if (variant === 'plain') {
    return (
      <Animated.View
        accessibilityRole="tooltip"
        {...webProps({id})}
        {...hover}
        style={[offset, fade, style]}>
        <View style={[styles.plain, {backgroundColor: colors.inverseSurface, borderRadius: shape.extraSmall}]}>
        {/* No clamp: a plain tooltip is content-sized, so the ellipsis could only fire on text that
            fits. M3 caps plain tooltips at a short phrase by contract — if the string is long enough
            to need truncating, the right component is the rich variant. */}
        <Text style={[typescale.bodySmall, {color: colors.inverseOnSurface}]}>
          {children}
        </Text>
        </View>
      </Animated.View>
    );
  }

  /* Leaving, the content is inert: no second press reaches an action. The wrapper still feels the pointer, so one that
     crosses the gap from the trigger while the tooltip leaves opens it again (WCAG 1.4.13 hoverable). */
  return (
    <Animated.View
      accessibilityRole="dialog"
      accessibilityLabel={accessibilityLabel || subhead || undefined}
      {...webProps({id})}
      {...hover}
      {...webProps({
        onFocus: () => { focusInside.current = true; onFocusIn?.(); },
        onBlur: (e?: unknown) => { focusInside.current = false; onFocusOut?.(e); },
      })}
      style={[offset, fade, style]}>
      <View pointerEvents={open ? undefined : 'none'} style={[styles.rich, {backgroundColor: colors.surfaceContainer, borderRadius: shape.medium}, elevation.level2]}>
      {subhead ? (
        <Text style={[typescale.titleSmall, styles.subhead, {color: colors.onSurfaceVariant}]}>{subhead}</Text>
      ) : null}
      {typeof children === 'string' ? (
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{children}</Text>
      ) : outsideGroup(children)}
      {actions && actions.length ? (
        <View style={styles.actions}>
          {actions.slice(0, 2).map((a) => (
            <Pressable
              key={a.label}
              onPress={open ? a.onPress || onDismiss : undefined}
              tabIndex={open ? 0 : -1}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              style={[styles.actionHit, {borderRadius: shape.extraSmall}]}>
              {({pressed, hovered, focused}: PressState) => (<>
                <StateLayer color={colors.primary} radius={shape.extraSmall} pressed={pressed} hovered={hovered} focused={focused} />
                <Text style={[typescale.labelLarge, {color: colors.primary}]}>{a.label}</Text>
              </>)}
            </Pressable>
          ))}
        </View>
      ) : null}
      </View>
    </Animated.View>
  );
}
