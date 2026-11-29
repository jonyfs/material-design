import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Switch} from '../../../components/forms/Switch';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, Grid, useAppState, fixtures as f} from '../../_shared';
import {cards} from '../data';

interface S { frozen: Record<string, boolean>; online: boolean; contactless: boolean }

export function Cards() {
  const {colors, typescale, shape} = useTheme();
  const [frozen, set] = useAppState<S, S['frozen']>((s) => s.frozen);
  const [online] = useAppState<S, boolean>((s) => s.online);
  const [contactless] = useAppState<S, boolean>((s) => s.contactless);
  return (
    <ScreenScroll>
      <Grid minItem={300}>
        {cards.map((c) => {
          const off = frozen[c.id];
          return (
            <Card key={c.id} variant="filled" style={{padding: 20, gap: 12, borderRadius: shape.extraLarge, backgroundColor: off ? colors.surfaceContainerHighest : colors.tertiaryContainer}}>
              <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                <Text style={[typescale.titleMedium, {color: colors.onTertiaryContainer}]}>{c.name}</Text>
                <Icon name={off ? 'lock' : 'contactless'} color={colors.onTertiaryContainer} />
              </View>
              <Text style={[typescale.titleLarge, {color: colors.onTertiaryContainer}]}>•••• •••• •••• {c.last4}</Text>
              <LinearProgress value={c.spent / c.limit} accessibilityLabel={`${c.name} limit used`} />
              <Text style={[typescale.labelMedium, {color: colors.onTertiaryContainer}]}>{f.money(c.spent)} of {f.money(c.limit)} this month{off ? ' · Frozen' : ''}</Text>
            </Card>
          );
        })}
      </Grid>
      <SectionTitle>Controls</SectionTitle>
      <Card variant="outlined">
        <List>
          {cards.map((c) => (
            <ListItem key={c.id} headline={`Freeze ${c.name}`} supporting={`Ending ${c.last4}`}
              trailing={<Switch value={!!frozen[c.id]} accessibilityLabel={`Freeze ${c.name}`} onValueChange={(v) => set((s: S) => ({frozen: {...s.frozen, [c.id]: v}}))} />} />
          ))}
          <ListItem headline="Online payments" trailing={<Switch value={online} accessibilityLabel="Online payments" onValueChange={(v) => set({online: v})} />} />
          <ListItem headline="Contactless" trailing={<Switch value={contactless} accessibilityLabel="Contactless" onValueChange={(v) => set({contactless: v})} />} />
        </List>
      </Card>
    </ScreenScroll>
  );
}
