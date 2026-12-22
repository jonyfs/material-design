import React from 'react';
import {Animated, Platform, Pressable, StyleSheet, Text, View, useModalFocus, useReducedMotion, useRovingFocus} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {webProps} from '../../webStyle';
import {ToggleFab} from '../buttons/ToggleFab';
import {Icon} from '../core/Icon';
import type {PressState} from '../pressState';
import {StateLayer} from '../StateLayer';
import {useDismissOnBack} from '../useDismissOnBack';
import {useMotionValue} from '../useMotionValue';
import {useOverlayMotion} from '../useOverlayMotion';

/**
 * FAB menu (M3 Expressive) — a `ToggleFab` that opens into a stack of labelled actions above it. The stack is rendered
 * inline above the FAB here; in your app place the whole thing absolute in a screen-filling container (RN has no
 * position:fixed).
 *
 * Shape, size and colour follow Compose Material 3 (`FloatingActionButtonMenuItem`, `FabMenuBaselineTokens`): each item is a
 * 56dp full-radius pill in `primaryContainer` with `onPrimaryContainer` content in `titleMedium`, 4dp apart, without a shadow.
 *
 * The items arrive one after another, the one nearest the FAB first: a fade and a short rise. They leave together.
 * Reduced motion keeps the fades and drops the rise.
 *
 * It is a menu button: the trigger keeps one name and reports whether it is expanded. Opening it moves focus to the first
 * item; the arrow keys, Home and End move between items; Escape and Android's back close it, and focus returns to the trigger.
 */
export interface FabMenuItem { key: string; label: string; icon: React.ReactNode; onPress?: () => void; }
export interface FabMenuProps {
  items?: FabMenuItem[];
  open?: boolean;
  /** Glyph of the trigger while closed. Defaults to `add`. */
  icon?: React.ReactNode;
  /** Glyph while open. Defaults to `icon` turned 45 degrees. */
  closeIcon?: React.ReactNode;
  /** The trigger, Escape or Android's back asked for the other state. */
  onToggle?: () => void;
  /** Accessible name of the trigger and of the menu. It stays the same while open: the expanded state says the rest. */
  openLabel?: string;
  /** @deprecated No effect. The trigger keeps `openLabel` and announces its expanded state instead of a second name. */
  closeLabel?: string;
  style?: object;
}

const STAGGER_MS = 40;
const RISE = 16;
const native = Platform.OS !== 'web';

const styles = StyleSheet.create({
  /* 8dp to the FAB, 4dp between items. */
  wrap: {alignItems: 'flex-end', gap: 8, alignSelf: 'flex-start'},
  menu: {alignItems: 'flex-end', gap: 4},
  /* minHeight, not height: at large text sizes the label grows the pill instead of overflowing it. */
  pill: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingHorizontal: 24},
});

type IconElement = React.ReactElement<{color?: string; size?: number}>;

/** Fades and lifts its item in after `delay`. `delay` null: the item was there from the start and does not animate. */
function Arrive({delay, children}: {delay: number | null; children: React.ReactNode}) {
  const {motion} = useTheme();
  const reduced = useReducedMotion();
  const [here, setHere] = React.useState(delay === null);
  React.useEffect(() => {
    if (here) return undefined;
    const timer = setTimeout(() => setHere(true), delay ?? 0);
    return () => clearTimeout(timer);
  }, [here, delay]);
  const opacity = useMotionValue(here ? 1 : 0, {spring: motion.spring.expressiveDefaultEffects, kind: 'effects', native});
  const translateY = useMotionValue(here ? 0 : RISE, {spring: motion.spring.standardDefaultSpatial, kind: 'spatial', native});
  return <Animated.View role="none" style={[{opacity}, reduced ? null : {transform: [{translateY}]}]}>{children}</Animated.View>;
}

export function FabMenu({items = [], open = false, icon = <Icon name="add" />, closeIcon, onToggle, openLabel = 'Open menu', style}: FabMenuProps) {
  const {colors, shape, typescale} = useTheme();
  const menu = React.useRef(null);
  const trigger = React.useRef<{focus?: () => void} | null>(null);
  const {mounted, fade} = useOverlayMotion(open);
  /* A menu that is already open on the first render neither animates in nor takes focus from the page. */
  const [fromStart, setFromStart] = React.useState(open);
  if (fromStart && !open) setFromStart(false);
  useModalFocus(open && !fromStart, {ref: menu, onDismiss: onToggle, trap: false, mounted});
  useDismissOnBack(open && !!onToggle, onToggle);
  const roving = useRovingFocus(items.length, {orientation: 'vertical'});
  /* `useModalFocus` answers Escape inside the menu. This is for focus on the trigger, or in a menu that was open from the start. */
  const onKeyDown = (e: {key?: string; preventDefault: () => void; stopPropagation: () => void}) => {
    if (e.key !== 'Escape' || !open || !onToggle) return;
    e.preventDefault();
    e.stopPropagation();
    trigger.current?.focus?.();
    onToggle();
  };
  return (
    <View onAccessibilityEscape={open ? onToggle : undefined} style={[styles.wrap, style]} {...webProps({onKeyDown})}>
      {mounted && items.length ? (
        /* Leaving, the items take no press and are hidden from assistive tech, so an action cannot run twice. */
        <Animated.View ref={menu} accessibilityRole={'menu' as any} accessibilityLabel={openLabel} pointerEvents={open ? 'box-none' : 'none'}
          accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
          {...webProps(open ? {} : {'aria-hidden': true})} style={[styles.menu, fade]}>
          {items.map((it, i) => (
            <Arrive key={it.key} delay={fromStart ? null : (items.length - 1 - i) * STAGGER_MS}>
              <Pressable {...roving(i)} onPress={it.onPress} accessibilityRole="menuitem" accessibilityLabel={it.label}
                style={[styles.pill, {backgroundColor: colors.primaryContainer, borderRadius: shape.full}]}>
                {({pressed, hovered, focused}: PressState) => (
                  <>
                    {/* `ringGap`: the ring hugs the pill, so it fits the 4dp to the next one instead of running under it. */}
                    <StateLayer ringGap color={colors.onPrimaryContainer} radius={shape.full} pressed={pressed} hovered={hovered} focused={focused} />
                    {React.isValidElement(it.icon)
                      ? React.cloneElement(it.icon as IconElement, {color: colors.onPrimaryContainer, size: (it.icon as IconElement).props.size ?? 24})
                      : it.icon}
                    <Text style={[typescale.titleMedium, {flexShrink: 1, color: colors.onPrimaryContainer}]}>{it.label}</Text>
                  </>
                )}
              </Pressable>
            </Arrive>
          ))}
        </Animated.View>
      ) : null}
      <ToggleFab ref={trigger} label={openLabel} expanded={open} icon={icon} expandedIcon={closeIcon} onExpandedChange={() => onToggle?.()} />
    </View>
  );
}
