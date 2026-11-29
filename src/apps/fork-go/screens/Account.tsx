import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {TextField} from '../../../components/forms/TextField';
import {Switch} from '../../../components/forms/Switch';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {me, addresses, places} from '../data';
import {Choice, Deco, Toast, type FgState} from '../ui';

const PAYMENTS = [{key: 'visa', label: 'Card ending 4821'}, {key: 'wallet', label: 'Wallet balance'}, {key: 'cash', label: 'Pay on delivery'}];
const DIETS = ['Vegetarian', 'No nuts', 'Halal friendly'];

export function Account() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<FgState>();
  const save = () => {
    const v = s.nameDraft.trim();
    if (v.length < 2) return set({nameError: 'Enter a name with at least 2 characters'});
    set({displayName: v, nameError: '', toast: 'Profile saved', undo: null});
  };
  return (
    <ScreenScroll maxWidth={640}>
      <View style={{alignItems: 'center', gap: 4}}>
        <Deco><Avatar name={s.displayName} size="xl" /></Deco>
        <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{s.displayName}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{me.email}</Text>
      </View>
      <TextField variant="outlined" label="Display name" value={s.nameDraft} error={!!s.nameError} errorText={s.nameError} onChangeText={(v) => set({nameDraft: v, nameError: ''})} />
      <Button variant="filled" size="m" disabled={s.nameDraft === s.displayName} onPress={save}>Save name</Button>
      <SectionTitle>Saved addresses</SectionTitle>
      {addresses.map((a) => (
        <Choice key={a.id} kind="radio" label={a.label} hint={a.line} selected={s.address === a.line} onChange={() => set({address: a.line, toast: `${a.label} is now your delivery address`, undo: null})} />
      ))}
      <SectionTitle>Payment</SectionTitle>
      {PAYMENTS.map((p) => <Choice key={p.key} kind="radio" label={p.label} selected={s.payment === p.key} onChange={() => set({payment: p.key})} />)}
      <SectionTitle>Dietary needs</SectionTitle>
      {DIETS.map((d) => <Choice key={d} kind="check" label={d} selected={s.diet.includes(d)} onChange={() => set({diet: s.diet.includes(d) ? s.diet.filter((x) => x !== d) : [...s.diet, d]})} />)}
      <SectionTitle>Preferences</SectionTitle>
      <Card variant="outlined">
        <List>
          <ListItem headline="Order updates" supporting="Notify me when the status changes" leading={<Icon name="notifications" />}
            trailing={<Switch value={s.notify} accessibilityLabel="Order updates" onValueChange={(v) => set({notify: v})} />} />
          <ListItem headline="Favorites" supporting={s.favorites.length ? s.favorites.map((id) => places.find((p) => p.id === id)?.name).join(', ') : 'Nothing saved yet'} leading={<Icon name="favorite" />} />
        </List>
      </Card>
      <Toast />
    </ScreenScroll>
  );
}
