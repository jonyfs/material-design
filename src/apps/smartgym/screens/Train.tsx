import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Chip, ChipSet} from '../../../components/collections/Chip';
import {ListItem, List} from '../../../components/collections/List';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {exercises, templates, type Group} from '../data';
import type {GymState} from '../state';

export const GROUPS: ('All' | Group)[] = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

export function Train() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<GymState>();
  const list = s.group === 'All' ? exercises : exercises.filter((e) => e.group === s.group);
  return (
    <ScreenScroll maxWidth={760}>
      <ChipSet>
        {GROUPS.map((g) => (
          <Chip key={g} variant="filter" label={g} selected={s.group === g} onPress={() => set({group: g})} />
        ))}
      </ChipSet>

      <SectionTitle>Templates</SectionTitle>
      {templates.map((t) => (
        <Card key={t.id} variant="outlined" style={{padding: 16, gap: 8}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{t.name}</Text>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
            {`${t.minutes} min · ${t.exerciseIds.length} exercises`}
          </Text>
          <Button variant="text" size="s" icon={<Icon name="list" />} onPress={() => nav.push({screen: 'exercise', params: {id: t.exerciseIds[0]}, title: t.name})}>
            Open first exercise
          </Button>
        </Card>
      ))}

      <SectionTitle>Exercises</SectionTitle>
      <List>
        {list.map((e) => (
          <ListItem key={e.id} headline={e.name} supporting={`${e.group} · ${e.equipment}`}
            leading={<Icon name={e.group === 'Legs' ? 'directions_walk' : 'fitness_center'} />}
            onPress={() => nav.push({screen: 'exercise', params: {id: e.id}, title: e.name})} />
        ))}
      </List>
      <View style={{height: 8}} />
    </ScreenScroll>
  );
}
