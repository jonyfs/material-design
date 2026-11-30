import React from 'react';
import {View, Text, Pressable} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Radio} from '../../components/forms/Radio';
import {Checkbox} from '../../components/forms/Checkbox';
import {Snackbar} from '../../components/collections/Snackbar';
import {useAppState} from '../_shared';
import type {Line, Order} from './data';

/** Hides a purely decorative node (an Avatar next to its text) from the accessibility tree. */
export function Deco({children}: {children: React.ReactNode}) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>{children}</View>;
}

export interface FgState {
  cart: Line[]; placeId: string; mode: 'delivery' | 'pickup'; tipPct: number; promo: string; promoInput: string; promoMsg: string; promoBad: boolean;
  address: string; leaveAtDoor: boolean; addressError: string;
  query: string; cuisines: string[]; veg: boolean; fast: boolean; promoBanner: boolean;
  favorites: string[]; menuTab: string; menuOpen: boolean;
  orders: Order[]; ordersTab: string; toast: string; undo: Line | null;
  ratings: Record<string, number>;
  displayName: string; nameDraft: string; nameError: string;
  payment: string; notify: boolean; diet: string[];
}

/**
 * One row of a radio group or checklist: the control carries the accessible name, the label beside it is
 * hidden from the tree (same text) and also toggles, so the whole 48dp row is clickable.
 */
export function Choice({kind, label, hint, selected, onChange}: {kind: 'radio' | 'check'; label: string; hint?: string; selected: boolean; onChange: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', minHeight: 48}}>
      {kind === 'radio'
        ? <Radio selected={selected} accessibilityLabel={label} onSelect={onChange} />
        : <Checkbox checked={selected} accessibilityLabel={label} onChange={onChange} />}
      <Pressable aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" focusable={false} tabIndex={-1} onPress={onChange} style={{flex: 1, paddingVertical: 8}}>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{label}</Text>
        {hint ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{hint}</Text> : null}
      </Pressable>
    </View>
  );
}

/** Snackbar bound to the app toast. Undo restores the last removed cart line. */
export function Toast() {
  const [s, set] = useAppState<FgState>();
  React.useEffect(() => {
    if (!s.toast) return;
    const id = setTimeout(() => set({toast: '', undo: null}), 6000);
    return () => clearTimeout(id);
  }, [s.toast, set]);
  return (
    <Snackbar inline open={!!s.toast} onDismiss={() => set({toast: '', undo: null})}
      action={s.undo ? {label: 'Undo', onPress: () => set({cart: [...s.cart, s.undo!], toast: '', undo: null})} : undefined}>
      {s.toast}
    </Snackbar>
  );
}
