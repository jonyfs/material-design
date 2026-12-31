import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, Placeholder, useAppState} from '../../_shared';
import {exercises, measurements} from '../data';
import {weeklyVolume} from '../rules';
import type {GymState} from '../state';

export function Progress() {
  const {colors, typescale} = useTheme();
  const [s] = useAppState<GymState>();
  const allSets = Object.values(s.logs).flat();
  const volume = weeklyVolume(allSets);
  const byExercise = Object.entries(s.logs).map(([id, sets]) => ({id, name: exercises.find((e) => e.id === id)?.name ?? id, volume: weeklyVolume(sets)}));
  const max = Math.max(1, ...byExercise.map((x) => x.volume));
  return (
    <ScreenScroll maxWidth={760} label="Progress">
      <Card variant="elevated" style={{padding: 16, gap: 8}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{`Training volume: ${volume.toLocaleString('en-US')} kg`}</Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Weight times reps across every logged set.</Text>
        <LinearProgress value={Math.min(1, volume / 10000)} accessibilityLabel="Volume against a 10,000 kg sample goal" />
      </Card>

      <SectionTitle>Volume by exercise</SectionTitle>
      {byExercise.map((x) => (
        <View key={x.id} style={{gap: 4}}>
          <Text style={[typescale.bodySmall, {color: colors.onSurface}]}>{`${x.name}: ${x.volume.toLocaleString('en-US')} kg`}</Text>
          <LinearProgress value={x.volume / max} accessibilityLabel={`${x.name} share of the top exercise`} />
        </View>
      ))}

      <SectionTitle>Body measurements</SectionTitle>
      <List>
        {measurements.map((m) => <ListItem key={m.id} headline={m.label} trailing={<Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{m.value}</Text>} />)}
      </List>

      <SectionTitle>Progress photos</SectionTitle>
      <View style={{flexDirection: 'row', gap: 8}}>
        <View style={{flex: 1}}><Placeholder seed="smartgym-before" height={200} radius={12} label="Before" /></View>
        <View style={{flex: 1}}><Placeholder seed="smartgym-now" height={200} radius={12} label="Now" /></View>
      </View>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Photos are placeholders in this sample. Nothing is uploaded.</Text>
    </ScreenScroll>
  );
}
