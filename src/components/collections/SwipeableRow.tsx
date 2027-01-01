import React from 'react';
import {View, Text, Pressable, Animated, PanResponder, StyleSheet, I18nManager, Platform, useReducedMotion, useWindowDimensions} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {moveTo} from '../../reducedMotion';
import {toRNSpring} from '../../theme/spring.js';
import {actionFit, swipeResponder} from './swipeCore';

/**
 * A list row that reveals actions when swiped — archive, cancel, mark as done.
 *
 * A swipe is invisible. Nothing on the row says it can be swiped, a mouse cannot do it, and a screen
 * reader cannot either, so a swipe must NEVER be the only way to reach an action. Every action is also
 * exposed as an `accessibilityAction` (VoiceOver/TalkBack read them from the rotor) and behind a visible
 * "More" button when `showMore` is set. The swipe is an accelerator, not the interface.
 *
 * Let go, the row settles by the flick's direction, or by distance when the finger was slow, on the theme's spring
 * from the finger's speed. Caught on the way, it is dragged from where it is. Dragged past the actions it stretches a little. Under reduced motion it still follows
 * the finger and settles at once.
 *
 * The row is at least 48dp tall, an action's touch target, and in rows too short for two label lines (under 56dp at
 * the default text size) the visible label keeps to one.
 *
 * A `destructive` action needs a second step: the first full swipe reveals it in the error colour, a tap
 * confirms. Swipe-to-delete with no confirmation is how users lose things by scrolling.
 */
export interface SwipeAction { key: string; label: string; icon: string; destructive?: boolean; onPress?: () => void; }
export interface SwipeableRowProps {
  children: React.ReactNode;
  actions: SwipeAction[];
  showMore?: boolean;
  /** Accessible name of the overflow button. */
  moreLabel?: string;
  /** Mirror the swipe: drag toward the right to reveal actions that sit on the left. Defaults to `I18nManager.isRTL`; on the web set it together with `dir="rtl"` on a parent. */
  rtl?: boolean;
  style?: object;
}

const W = 72;

/*
 * A held Enter repeats its click. Once it has opened the row or run an action, focus has moved, so the repeats
 * would press whatever it landed on: an action, the next row, an empty screen's button. Web only: from the
 * Enter or Space pressed on the row, repeats are swallowed for the whole page until that key is let go.
 * One guard for all rows, and it outlives a row its action removes, which is when it is needed most.
 * A mouse or touch activation holds no key, so it starts none.
 */
let heldKey: AbortController | undefined;
const pressesOnRepeat = (key: string) => key === 'Enter' || key === ' ';
const swallow = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); };
function guardHeldKey(event: KeyboardEvent) {
  const {key, repeat} = event;
  if (!pressesOnRepeat(key)) return;
  /* Already held when focus arrived on the row: it was pressed elsewhere, so it presses nothing here. */
  if (repeat) return swallow(event);
  heldKey?.abort();
  const held = (heldKey = new AbortController());
  document.addEventListener('keydown', (e) => {
    if (e.repeat && pressesOnRepeat(e.key)) swallow(e);
  }, {capture: true, signal: held.signal});
  document.addEventListener('keyup', (e) => { if (e.key === key) held.abort(); }, {capture: true, signal: held.signal});
  window.addEventListener('blur', () => held.abort(), {signal: held.signal});
}

export function SwipeableRow({children, actions = [], showMore = false, moreLabel = 'More actions', rtl: rtlProp, style}: SwipeableRowProps) {
  const {colors, typescale, motion} = useTheme();
  const spring = motion.spring.standardDefaultSpatial;
  const rtl = rtlProp ?? I18nManager.isRTL;
  const reduced = useReducedMotion();
  const x = React.useRef(new Animated.Value(0)).current;
  const [open, setOpen] = React.useState(false);
  const reveal = actions.length * W;
  const {fontScale} = useWindowDimensions();
  const [height, setHeight] = React.useState(0);
  const fit = actionFit(height, typescale.labelSmall.lineHeight, fontScale);
  const snap = (to: number, velocity = 0) => {
    moveTo(x, to, reduced, () => Animated.spring(x, {
      toValue: to, velocity, ...toRNSpring(spring), useNativeDriver: Platform.OS !== 'web',
      overshootClamping: to === 0, // the closed edge is a wall: past it there is only the page behind the row
    }));
    setOpen(to !== 0);
  };
  const pan = React.useMemo(() => PanResponder.create(
    swipeResponder({open, reveal, rtl, setValue: (v) => x.setValue(v), stop: (at) => x.stopAnimation(at), snap}),
  ), [open, reveal, rtl, reduced, spring]);
  const underRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const moreRef = React.useRef<React.ComponentRef<typeof View>>(null);
  /* The actions come before the More button in Tab order, so opening from that button moves focus to the first one. */
  const toFirst = React.useRef(false);
  React.useEffect(() => {
    if (!open || !toFirst.current) return;
    toFirst.current = false;
    (underRef.current as unknown as HTMLElement | null)?.querySelector?.<HTMLElement>('[role="button"], button')?.focus({preventScroll: true});
  }, [open]);
  React.useEffect(() => {
    if (Platform.OS !== 'web') return;
    const nodes = [underRef.current, moreRef.current] as unknown as (HTMLElement | null)[];
    for (const n of nodes) n?.addEventListener?.('keydown', guardHeldKey, true);
    return () => { for (const n of nodes) n?.removeEventListener?.('keydown', guardHeldKey, true); };
  }, [showMore]);
  const run = (a: SwipeAction) => {
    snap(0);
    a.onPress?.();
    /* The row is closing over the action that has focus. Unless `onPress` moved it, focus goes to the More button. */
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const under = underRef.current as unknown as HTMLElement | null;
    if (!under?.contains(document.activeElement)) return;
    (moreRef.current as unknown as HTMLElement | null)?.querySelector<HTMLElement>('[role="button"]')?.focus({preventScroll: true});
  };
  return (
    <View
      accessibilityActions={actions.map((a) => ({name: a.key, label: a.label}))}
      onAccessibilityAction={(e) => { const a = actions.find((x) => x.key === e.nativeEvent.actionName); if (a) a.onPress?.(); }}
      style={[styles.root, {minHeight: fit.minHeight}, style]}>
      <View ref={underRef} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={styles.under}>
        {actions.map((a) => (
          <Pressable key={a.key} onPress={() => run(a)} accessibilityRole="button" accessibilityLabel={a.label}
            tabIndex={open ? 0 : -1} accessibilityElementsHidden={!open}
            style={[styles.action, {backgroundColor: a.destructive ? colors.error : colors.secondaryContainer}]}>
            {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={a.destructive ? colors.onError : colors.onSecondaryContainer} pressed={pressed} hovered={hovered} focused={focused} />
              <Icon name={a.icon} size={22} color={a.destructive ? colors.onError : colors.onSecondaryContainer} />
              <Text numberOfLines={fit.lines} style={[typescale.labelSmall, {textAlign: 'center', paddingHorizontal: 4, color: a.destructive ? colors.onError : colors.onSecondaryContainer}]}>{a.label}</Text>
            </>)}
          </Pressable>
        ))}
      </View>
      <Animated.View {...pan.panHandlers} style={[styles.front, {backgroundColor: colors.surface, transform: [{translateX: x}]}]}>
        <View style={styles.content}>{children}</View>
        {showMore ? (
          <View ref={moreRef}>
            <IconButton variant="standard" icon={<Icon name="more_vert" />} accessibilityLabel={moreLabel} onPress={() => { toFirst.current = !open && Platform.OS === 'web'; snap(open ? 0 : rtl ? reveal : -reveal); }} />
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {overflow: 'hidden'},
  under: {position: 'absolute', top: 0, bottom: 0, end: 0, flexDirection: 'row'},
  action: {width: W, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4},
  front: {flexGrow: 1, flexDirection: 'row', alignItems: 'center'},
  content: {flex: 1, minWidth: 0},
});
