import React from 'react';
import {View, Text, Pressable, Animated, PanResponder, StyleSheet, I18nManager, Platform, useReducedMotion} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {moveTo} from '../../reducedMotion';
import {swipeOffset, swipeSettle} from './swipeCore';

/**
 * A list row that reveals actions when swiped — archive, cancel, mark as done.
 *
 * A swipe is invisible. Nothing on the row says it can be swiped, a mouse cannot do it, and a screen
 * reader cannot either, so a swipe must NEVER be the only way to reach an action. Every action is also
 * exposed as an `accessibilityAction` (VoiceOver/TalkBack read them from the rotor) and behind a visible
 * "More" button when `showMore` is set. The swipe is an accelerator, not the interface.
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

export function SwipeableRow({children, actions = [], showMore = false, moreLabel = 'More actions', rtl: rtlProp, style}: SwipeableRowProps) {
  const {colors, typescale} = useTheme();
  const rtl = rtlProp ?? I18nManager.isRTL;
  const reduced = useReducedMotion();
  const x = React.useRef(new Animated.Value(0)).current;
  const [open, setOpen] = React.useState(false);
  const reveal = actions.length * W;
  const snap = (to: number) => { moveTo(x, to, reduced, () => Animated.spring(x, {toValue: to, useNativeDriver: Platform.OS !== 'web', bounciness: 0})); setOpen(to !== 0); };
  const pan = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => x.setValue(swipeOffset(g.dx, open, reveal, rtl)),
    onPanResponderRelease: (_, g) => snap(swipeSettle(g.dx, open, reveal, rtl)),
  }), [open, reveal, rtl, reduced]);
  const run = (a: SwipeAction) => { snap(0); a.onPress?.(); };
  return (
    <View
      accessibilityActions={actions.map((a) => ({name: a.key, label: a.label}))}
      onAccessibilityAction={(e) => { const a = actions.find((x) => x.key === e.nativeEvent.actionName); if (a) a.onPress?.(); }}
      style={[styles.root, style]}>
      <View style={styles.under}>
        {actions.map((a) => (
          <Pressable key={a.key} onPress={() => run(a)} accessibilityRole="button" accessibilityLabel={a.label}
            tabIndex={open ? 0 : -1} accessibilityElementsHidden={!open}
            style={[styles.action, {backgroundColor: a.destructive ? colors.error : colors.secondaryContainer}]}>
            <Icon name={a.icon} size={22} color={a.destructive ? colors.onError : colors.onSecondaryContainer} />
            <Text numberOfLines={2} style={[typescale.labelSmall, {textAlign: 'center', paddingHorizontal: 4, color: a.destructive ? colors.onError : colors.onSecondaryContainer}]}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
      <Animated.View {...pan.panHandlers} style={[styles.front, {backgroundColor: colors.surface, transform: [{translateX: x}]}]}>
        <View style={styles.content}>{children}</View>
        {showMore ? (
          <IconButton variant="standard" icon={<Icon name="more_vert" />} accessibilityLabel={moreLabel} onPress={() => snap(open ? 0 : rtl ? reveal : -reveal)} />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {overflow: 'hidden'},
  under: {position: 'absolute', top: 0, bottom: 0, end: 0, flexDirection: 'row'},
  action: {width: W, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4},
  front: {flexDirection: 'row', alignItems: 'center'},
  content: {flex: 1, minWidth: 0},
});
