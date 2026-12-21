import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Select} from '../../../components/forms/Select';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {Accordion} from '../../../components/collections/Accordion';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, useAppState, countLabel} from '../../_shared';
import {ALL_INGREDIENTS, PANTRY_GROUPS, addPantryItem, setPantryQty, removePantryRow, stepperMax, display, fmtQty} from '../data';
import {Toast, type PpState} from '../ui';

export function Pantry() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<PpState>();
  const groups = [...PANTRY_GROUPS, 'Other'].filter((g) => s.pantry.some((p) => p.group === g));
  const add = () => {
    const name = s.pantryText.trim().toLowerCase();
    if (!name) return set({pantryError: 'Type or pick an ingredient'});
    set({
      ...addPantryItem(s, {name, qty: s.pantryQty, unit: s.pantryUnit}),
      pantryText: '', pantryQty: 1, pantryUnit: '', pantryError: '', toast: `${name} added to your pantry`,
    });
  };
  return (
    <ScreenScroll maxWidth={640}>
      <SectionTitle>Add to pantry</SectionTitle>
      <Autocomplete label="Ingredient" variant="outlined" freeSolo minChars={1} value={s.pantryText} error={!!s.pantryError} errorText={s.pantryError}
        options={ALL_INGREDIENTS.map((n) => ({label: n, value: n}))} emptyText="No match, press Add to keep your own"
        onChangeText={(t) => set({pantryText: t, pantryError: ''})} onSelect={(o) => set({pantryText: o.label, pantryError: ''})} />
      <NumberStepper label="Quantity" value={s.pantryQty} min={1} max={99999} step={s.pantryUnit === 'g' || s.pantryUnit === 'ml' ? 50 : 1} onChange={(v) => set({pantryQty: v})} />
      <Select label="Unit" value={s.pantryUnit} options={[{label: 'Pieces', value: ''}, {label: 'Grams (g)', value: 'g'}, {label: 'Kilograms (kg)', value: 'kg'}, {label: 'Millilitres (ml)', value: 'ml'}, {label: 'Litres (l)', value: 'l'}]} onChange={(v) => set({pantryUnit: v})} />
      <Button variant="filled" size="m" icon={<Icon name="add" />} onPress={add}>Add to pantry</Button>
      <SectionTitle>{`In your pantry (${s.pantry.length})`}</SectionTitle>
      {groups.length ? (
        <Accordion multiple defaultOpen={[groups[0]]} items={groups.map((g) => ({
          key: g, title: g, supporting: countLabel(s.pantry.filter((p) => p.group === g).length, 'item'),
          content: (
            <View style={{gap: 8}}>
              {s.pantry.filter((p) => p.group === g).map((p) => (
                <View key={p.key} style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                  <View style={{flex: 1}}>
                    <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{p.name}</Text>
                    <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{fmtQty(display(p.qty, p.unit))}</Text>
                  </View>
                  <NumberStepper label={`Quantity of ${p.name}`} value={p.qty} min={1} max={stepperMax(p.qty)} step={p.unit === 'g' || p.unit === 'ml' ? 50 : 1} onChange={(v) => set({pantry: setPantryQty(s.pantry, p.key, v)})} />
                  <IconButton icon={<Icon name="delete" />} accessibilityLabel={`Remove ${p.name}`} onPress={() => set({pantry: removePantryRow(s.pantry, p.key), toast: `${p.name} removed`})} />
                </View>
              ))}
            </View>
          ),
        }))} />
      ) : <EmptyState icon="kitchen" headline="Your pantry is empty" body="Add what you have and the shopping list skips it." />}
      <Toast />
    </ScreenScroll>
  );
}
