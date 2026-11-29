import React from 'react';
import {View, Text, Pressable} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Radio} from '../../components/forms/Radio';
import {Checkbox} from '../../components/forms/Checkbox';
import {Snackbar} from '../../components/collections/Snackbar';
import type {UploadFile} from '../../components/forms/FileUpload';
import {useAppState} from '../_shared';
import type {Pet, Task, Visit, CartLine, Post} from './data';

export interface PawState {
  pets: Pet[]; tasks: Task[]; done: Record<string, boolean>; careDay: string; carePet: string;
  visits: Visit[]; visitsTab: string; files: UploadFile[]; fileCursor: number;
  book: {petId: string; services: string[]; staff: string | null; day: string; time: string; error: string};
  taskDraft: {title: string; petId: string; time: string; every: string; error: string};
  petDraft: {name: string; species: string; color: string; months: string; error: string};
  cart: CartLine[]; cartOpen: boolean; promo: string; promoInput: string; promoMsg: string; promoBad: boolean; shopCat: string; shopQuery: string;
  posts: Post[]; postText: string; postError: string; topic: string; guideBanner: boolean;
  toast: string;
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
  const [s, set] = useAppState<PawState>();
  React.useEffect(() => {
    if (!s.toast) return;
    const id = setTimeout(() => set({toast: ''}), 5000);
    return () => clearTimeout(id);
  }, [s.toast, set]);
  return <Snackbar inline open={!!s.toast} onDismiss={() => set({toast: ''})}>{s.toast}</Snackbar>;
}
