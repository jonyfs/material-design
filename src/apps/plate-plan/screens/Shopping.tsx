import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {TextField} from '../../../components/forms/TextField';
import {Dialog} from '../../../components/collections/Dialog';
import {EmptyState} from '../../../components/collections/EmptyState';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {recipes, shoppingList, parseQty, fmtQty, type ListItem, type PantryItem} from '../data';
import {Choice, Toast, type PpState} from '../ui';

const keyOf = (i: {name: string; unit: string}) => `${i.name}|${i.unit}`;

export function itemsFor(s: PpState): ListItem[] {
  const merged = [...shoppingList(s.plan, recipes, s.pantry)];
  for (const e of s.extras) {
    const hit = merged.find((m) => keyOf(m) === keyOf(e));
    if (hit) hit.qty += e.qty; else merged.push({...e});
  }
  return merged;
}

export function Shopping() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PpState>();
  const items = itemsFor(s);
  const done = items.filter((i) => s.checked.includes(keyOf(i)));
  const add = () => {
    const name = s.extraName.trim().toLowerCase();
    const qty = parseQty(s.extraQty);
    if (!name) return set({extraError: 'Enter an item name'});
    if (qty === null || qty <= 0) return set({extraError: 'Enter a quantity above zero, for example 2'});
    set({extras: [...s.extras, {name, unit: '', qty}], extraName: '', extraQty: '', extraError: '', toast: `${name} added to the list`});
  };
  const toPantry = () => {
    const next: PantryItem[] = [...s.pantry];
    for (const d of done) {
      const hit = next.find((p) => p.name === d.name && p.unit === d.unit);
      if (hit) hit.qty += d.qty; else next.push({key: `p-${next.length + 1}-${d.name}`, name: d.name, qty: d.qty, unit: d.unit, group: 'Other'});
    }
    const gone = done.map(keyOf);
    set({pantry: next.map((p) => ({...p})), extras: s.extras.filter((e) => !gone.includes(keyOf(e))), checked: s.checked.filter((k) => !gone.includes(k)), toast: `${done.length} ${done.length === 1 ? 'item' : 'items'} moved to your pantry`});
  };
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={640}>
        <Card variant="filled" style={{padding: 16, gap: 8}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{done.length} of {items.length} picked up</Text>
          <LinearProgress value={items.length ? done.length / items.length : 0} accessibilityLabel={`${done.length} of ${items.length} items picked up`} />
        </Card>
        {items.length ? (
          <Card variant="outlined" style={{paddingHorizontal: 8}}>
            {items.map((i) => (
              <Choice key={keyOf(i)} kind="check" label={`${i.name}`} hint={fmtQty(i)} selected={s.checked.includes(keyOf(i))}
                onChange={() => set({checked: s.checked.includes(keyOf(i)) ? s.checked.filter((k) => k !== keyOf(i)) : [...s.checked, keyOf(i)]})} />
            ))}
          </Card>
        ) : <EmptyState icon="shopping_basket" headline="Nothing to buy" body="Plan some meals and what you are missing shows up here." action={{label: 'Plan meals', onPress: () => nav.select('plan')}} />}
        {done.length ? <Button variant="filled" size="m" icon={<Icon name="kitchen" />} onPress={toPantry}>{`Move ${done.length} to pantry`}</Button> : null}
        <SectionTitle>Add an item</SectionTitle>
        <TextField variant="outlined" label="Item" value={s.extraName} onChangeText={(v) => set({extraName: v, extraError: ''})} />
        <TextField variant="outlined" label="Quantity" value={s.extraQty} keyboardType="decimal-pad" error={!!s.extraError} errorText={s.extraError} onChangeText={(v) => set({extraQty: v, extraError: ''})} />
        <Button variant="tonal" size="m" onPress={add}>Add to list</Button>
        {items.length ? <Button variant="text" size="m" onPress={() => set({clearOpen: true})}>Clear list</Button> : null}
        <Toast />
      </ScreenScroll>
      <Dialog open={s.clearOpen} headline="Clear the list?" onDismiss={() => set({clearOpen: false})}
        actions={<><Button variant="text" size="m" onPress={() => set({clearOpen: false})}>Keep list</Button>
          <Button variant="text" size="m" onPress={() => set({plan: {}, extras: [], checked: [], clearOpen: false, toast: 'Meal plan and list cleared'})}>Clear everything</Button></>}>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>The list comes from your meal plan, so this also clears the plan. Your pantry stays as it is.</Text>
      </Dialog>
    </View>
  );
}
