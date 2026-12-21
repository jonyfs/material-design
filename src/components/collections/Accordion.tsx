import React from 'react';
import {View, Text, Pressable, Animated, StyleSheet, Easing, Platform, useReducedMotion} from '../../rn';
import {moveTo} from '../../reducedMotion';
import {easing} from '../../theme/easing.js';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {Icon} from '../core/Icon';

/**
 * Sections that expand in place — an FAQ, a settings group, the details under a summary.
 *
 * Reach for it when the sections are independent and the user wants ONE of them; if they will read
 * them all, an accordion only adds taps, and a plain scrolling page is better. If the sections are
 * steps in order, use `Stepper`.
 *
 * `multiple` decides whether opening one closes the others. Single-open suits FAQs, where each answer is
 * read alone; multiple suits settings, where comparing two groups is the point. Single-open is the
 * default because collapsing what the user was reading is surprising only when they asked to compare.
 *
 * Each header is a real button carrying `aria-expanded` and `aria-controls`, and the panel is a region
 * labelled by its header — the WAI-ARIA accordion pattern — so a screen-reader user hears "Shipping,
 * collapsed, button" and can open it without guessing.
 *
 * The chevron rotates; the panel does not animate its height. Animating height means measuring content
 * first, which in RN costs an extra layout pass per open and stutters on long panels. The chevron alone
 * carries the state change, which is all the eye needs to connect header and panel.
 */
export interface AccordionItem { key: string; title: string; supporting?: string; content: React.ReactNode; disabled?: boolean; }
export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  /** Controlled open keys. Omit, with `defaultOpen`, for uncontrolled use. */
  open?: string[];
  defaultOpen?: string[];
  onChange?: (open: string[]) => void;
  variant?: 'divided' | 'separated';
  style?: object;
}

let uid = 0;
const TURN = easing('standard', Easing);

function Chevron({open, color, faded}: {open: boolean; color: string; faded: boolean}) {
  const {motion, state} = useTheme();
  const v = React.useRef(new Animated.Value(open ? 1 : 0)).current;
  const reduced = useReducedMotion();
  React.useEffect(() => {
    const to = open ? 1 : 0;
    moveTo(v, to, reduced, () => Animated.timing(v, {toValue: to, duration: motion.duration.short4, easing: TURN, useNativeDriver: Platform.OS !== 'web'}));
  }, [open, reduced]);
  const rotate = v.interpolate ? v.interpolate({inputRange: [0, 1], outputRange: ['0deg', '180deg']}) : (open ? '180deg' : '0deg');
  return <Animated.View style={{transform: [{rotate}], opacity: faded ? state.disabledContent : 1}}><Icon name="expand_more" size={24} color={color} /></Animated.View>;
}

export function Accordion({items = [], multiple = false, open, defaultOpen = [], onChange, variant = 'divided', style}: AccordionProps) {
  const {colors, typescale, shape, state} = useTheme();
  const id = React.useMemo(() => 'acc' + ++uid, []);
  const [own, setOwn] = React.useState(defaultOpen);
  const current = open ?? own;
  const toggle = (k: string) => {
    const isOpen = current.includes(k);
    const next = isOpen ? current.filter((x) => x !== k) : multiple ? [...current, k] : [k];
    if (open === undefined) setOwn(next);
    onChange?.(next);
  };
  const separated = variant === 'separated';
  return (
    <View style={[separated ? styles.gapped : null, style]}>
      {items.map((it, i) => {
        const on = current.includes(it.key);
        /* Disabled is the M3 tone, not a faded root (#210): on-surface text and chevron, each faded once to 38%. */
        const soft = it.disabled ? colors.onSurface : colors.onSurfaceVariant;
        const hid = id + '-h-' + it.key, pid = id + '-p-' + it.key;
        return (
          <View
            key={it.key}
            style={[
              separated ? {backgroundColor: on ? colors.surfaceContainerHigh : colors.surfaceContainer, borderRadius: shape.large, overflow: 'hidden'} : null,
              !separated && i > 0 ? {borderTopWidth: 1, borderTopColor: colors.outlineVariant} : null,
            ]}>
            <Pressable
              nativeID={hid}
              onPress={() => toggle(it.key)}
              disabled={it.disabled}
              accessibilityRole="button"
              accessibilityState={{expanded: on, disabled: it.disabled}}
              aria-expanded={on}
              aria-controls={pid}
              style={styles.head}>
              {({pressed, hovered, focused}: PressState) => (<>
              <StateLayer color={colors.onSurface} pressed={pressed && !it.disabled} hovered={hovered && !it.disabled} focused={focused && !it.disabled} />
              <View style={[styles.headText, it.disabled ? {opacity: state.disabledContent} : null]}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{it.title}</Text>
                {it.supporting ? <Text style={[typescale.bodyMedium, {color: soft}]}>{it.supporting}</Text> : null}
              </View>
              <Chevron open={on} color={soft} faded={!!it.disabled} />
              </>)}
            </Pressable>
            {on ? (
              <View nativeID={pid} role="region" aria-labelledby={hid} style={styles.panel}>
                {typeof it.content === 'string'
                  ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{it.content}</Text>
                  : it.content}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gapped: {gap: 8},
  head: {flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingVertical: 12, paddingHorizontal: 16},
  headText: {flex: 1, minWidth: 0, gap: 2},
  panel: {paddingHorizontal: 16, paddingBottom: 16},
});
