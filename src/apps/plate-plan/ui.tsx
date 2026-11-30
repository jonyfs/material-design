import React from 'react';
import {View, Text, Pressable} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Radio} from '../../components/forms/Radio';
import {Checkbox} from '../../components/forms/Checkbox';
import {Snackbar} from '../../components/collections/Snackbar';
import {useAppState} from '../_shared';
import type {CalendarView} from '../../components/expressive/Calendar';
import type {Plan, PantryItem, ListItem, Slot} from './data';

export interface PpState {
  query: string; tags: string[]; page: number; avoid: string[]; hideAvoided: boolean; defaultServings: number; reminders: boolean;
  ratings: Record<string, number>;
  plan: Plan; day: string; view: string;
  addSlot: Slot | null; pickText: string; pickId: string; pickServings: number; pickError: string;
  pantry: PantryItem[]; pantryText: string; pantrySeq: number; pantryQty: number; pantryUnit: string; calView: CalendarView; calDate: string; pantryError: string;
  checked: string[]; extras: ListItem[]; extraName: string; extraQty: string; extraError: string; clearOpen: boolean;
  cooked: Record<string, number[]>; toast: string;
}

/** Hides a purely decorative node from the accessibility tree. */
export function Deco({children}: {children: React.ReactNode}) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>{children}</View>;
}

/** A radio or checkbox row: the control carries the accessible name, the visible label toggles it too. */
export function Choice({kind, label, hint, selected, onChange}: {kind: 'radio' | 'check'; label: string; hint?: string; selected: boolean; onChange: () => void}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', minHeight: 48}}>
      {kind === 'radio'
        ? <Radio selected={selected} accessibilityLabel={label} onSelect={onChange} />
        : <Checkbox checked={selected} accessibilityLabel={label} onChange={onChange} />}
      <Pressable aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" focusable={false} tabIndex={-1} onPress={onChange} style={{flex: 1, paddingVertical: 8}}>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface, textDecorationLine: selected && kind === 'check' ? 'line-through' : 'none'}]}>{label}</Text>
        {hint ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{hint}</Text> : null}
      </Pressable>
    </View>
  );
}

export function Toast() {
  const [s, set] = useAppState<PpState>();
  React.useEffect(() => {
    if (!s.toast) return;
    const id = setTimeout(() => set({toast: ''}), 5000);
    return () => clearTimeout(id);
  }, [s.toast, set]);
  return <Snackbar inline open={!!s.toast} onDismiss={() => set({toast: ''})}>{s.toast}</Snackbar>;
}
