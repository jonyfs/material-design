import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {ChipInput} from '../../../components/forms/ChipInput';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {Switch} from '../../../components/forms/Switch';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {me, ALL_INGREDIENTS} from '../data';
import {Deco, Toast, type PpState} from '../ui';

export function Settings() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<PpState>();
  return (
    <ScreenScroll maxWidth={640}>
      <View style={{alignItems: 'center', gap: 4}}>
        <Deco><Avatar name={me.name} size="xl" /></Deco>
        <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{me.name}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{me.email}</Text>
      </View>
      <SectionTitle>Ingredients to avoid</SectionTitle>
      <ChipInput label="Avoid" placeholder="Type an ingredient and press Enter" value={s.avoid} max={8}
        validate={(t) => ALL_INGREDIENTS.includes(t.toLowerCase())} supporting="Only ingredients used in recipes are accepted, for example onion."
        onChange={(v) => set({avoid: v.map((x) => x.toLowerCase()), page: 1, toast: `Avoiding ${v.length} ${v.length === 1 ? 'ingredient' : 'ingredients'}`})} />
      <SectionTitle>Planning</SectionTitle>
      <NumberStepper label="Default servings" value={s.defaultServings} min={1} max={12} onChange={(v) => set({defaultServings: v})} />
      <Card variant="outlined">
        <List>
          <ListItem headline="Hide recipes I avoid" supporting="Removes them from the Recipes list" leading={<Icon name="visibility_off" />}
            trailing={<Switch value={s.hideAvoided} accessibilityLabel="Hide recipes I avoid" onValueChange={(v) => set({hideAvoided: v, page: 1})} />} />
          <ListItem headline="Dinner reminders" supporting="A nudge at 17:00 when dinner is planned" leading={<Icon name="notifications" />}
            trailing={<Switch value={s.reminders} accessibilityLabel="Dinner reminders" onValueChange={(v) => set({reminders: v, toast: v ? 'Reminders on' : 'Reminders off'})} />} />
        </List>
      </Card>
      <Toast />
    </ScreenScroll>
  );
}
