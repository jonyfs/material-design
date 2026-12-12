import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppState, type Route} from '../../_shared';
import {exercises} from '../data';
import {countReps, simulatedSetSamples, suggestWeight, weeklyVolume} from '../rules';
import type {GymState} from '../state';

const TARGET_REPS = 8;

/** Exercise detail: simulated watch tracking, progressive-overload suggestion and the set log. */
export function Exercise({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<GymState>();
  const id = String(route.params?.id ?? '');
  const ex = exercises.find((e) => e.id === id);
  if (!ex) return <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>Exercise not found.</Text>;
  const sets = s.logs[id] ?? [];
  const last = sets[sets.length - 1] ?? null;
  const next = suggestWeight(last, TARGET_REPS);
  const tracked = s.lastTracked && s.lastTracked.exerciseId === id ? s.lastTracked.reps : null;

  const simulateSet = () => {
    // A deterministic motion signal stands in for the watch sensor: the app counts the peaks like real data.
    const reps = countReps(simulatedSetSamples(TARGET_REPS), {threshold: 1.5, minGap: 20});
    set({lastTracked: {exerciseId: id, reps}});
  };
  const logSet = () => {
    const weightKg = next.weightKg ?? 20;
    const reps = tracked ?? TARGET_REPS;
    set({logs: {...s.logs, [id]: [...sets, {weightKg, reps}]}});
  };

  return (
    <ScreenScroll maxWidth={760}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${ex.group} · ${ex.equipment}`}</Text>

      <Card variant="elevated" style={{padding: 16, gap: 12}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>Auto-tracking</Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
          Your watch counts reps from motion, so you do not log them by hand. This sample simulates one set of {TARGET_REPS} reps.
        </Text>
        <Button variant="tonal" size="m" icon={<Icon name="sensors" />} onPress={simulateSet}>Simulate a set</Button>
        <Text accessibilityLiveRegion="polite" style={[typescale.bodyMedium, {color: colors.onSurface}]}>
          {tracked === null ? 'No set tracked yet.' : `Tracked ${tracked} reps from motion.`}
        </Text>
      </Card>

      <SectionTitle>Next load</SectionTitle>
      <Card variant="outlined" style={{padding: 16, gap: 8}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>
          {next.change === 'start' ? 'No history yet: start with a light weight.' : `${next.weightKg} kg for ${TARGET_REPS} reps`}
        </Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>
          {next.change === 'up' ? 'You beat the target last time: the load goes up.'
            : next.change === 'down' ? 'Reps fell short: the load comes down about 5%.'
            : next.change === 'hold' ? 'Hit the target: hold the load and add reps.' : 'Log a set to get a suggestion.'}
        </Text>
        <Button variant="filled" size="m" icon={<Icon name="add" />} onPress={logSet}>{`Log set at ${next.weightKg ?? 20} kg`}</Button>
      </Card>

      <SectionTitle>{`Sets · volume ${weeklyVolume(sets).toLocaleString('en-US')} kg`}</SectionTitle>
      {sets.length === 0 ? (
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No sets logged for this exercise.</Text>
      ) : (
        <List>
          {sets.map((st, i) => (
            <ListItem key={`${i}-${st.weightKg}-${st.reps}`} headline={`${st.weightKg} kg × ${st.reps} reps`} supporting={`Set ${i + 1}`} />
          ))}
        </List>
      )}
      <View style={{height: 8}} />
    </ScreenScroll>
  );
}
