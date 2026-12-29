import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Avatar} from '../../../components/core/Avatar';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {ExpressiveTextField} from '../../../components/expressive/ExpressiveTextField';
import {MaterialShape} from '../../../components/expressive/MaterialShape';
import {Carousel} from '../../../components/expressive/Carousel';
import {VariableHeading} from '../../../components/futurist/VariableHeading';
import {ScreenScroll, SectionTitle, useAppState, countLabel, fixtures as f, type Route} from '../../_shared';
import {achievements, board} from '../data';
import type {LingoState} from '../state';
import {Deco, KV, Muted, Stat} from '../ui';
import {Snackbar} from '../../../components/collections/Snackbar';

export function Profile() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<LingoState>();
  const save = () => {
    const v = s.nameDraft.trim();
    if (v.length < 2) return set({nameError: 'Use at least 2 characters'});
    set({name: v, nameError: null, snack: 'Name saved'});
  };
  return (
    <ScreenScroll maxWidth={640}>
      <View style={{alignItems: 'center', gap: 8}}>
        <Deco><Avatar name={s.name} size="xl" /></Deco>
        <VariableHeading trigger="press" axes={{wght: 700}} style={[typescale.headlineMedium, {color: colors.onSurface}]}>{s.name}</VariableHeading>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center'}}>
          <Stat icon="bolt" text={`${s.xp} XP`} />
          <Stat icon="local_fire_department" text={`${s.streak} day streak`} />
        </View>
      </View>
      <SectionTitle>Daily goal</SectionTitle>
      <SegmentedButton accessibilityLabel="Daily goal in minutes" segments={[{key: '5', label: '5 min'}, {key: '10', label: '10 min'}, {key: '20', label: '20 min'}]} selected={[String(s.goalMin)]} onChange={(k) => k[0] && set({goalMin: Number(k[0])})} />
      <Muted>{`Reminders will aim for ${s.goalMin} minutes a day.`}</Muted>
      <SectionTitle>Display name</SectionTitle>
      <ExpressiveTextField label="Name" labelPosition="above" value={s.nameDraft} error={!!s.nameError} errorText={s.nameError ?? undefined} onChangeText={(t) => set({nameDraft: t, nameError: null})} />
      <Button variant="filled" size="m" onPress={save}>Save name</Button>
      <SectionTitle>Achievements</SectionTitle>
      <Carousel variant="uncontained" label="Achievements" onSelect={(_, i) => set({snack: `${achievements[i].label}: ${achievements[i].supporting}. ${s.earned.includes(achievements[i].key) ? 'Earned' : 'Not earned yet'}`})}
        items={achievements.map((a) => ({key: a.key, label: a.label, supporting: s.earned.includes(a.key) ? 'Earned' : 'Locked', media: (
          <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: s.earned.includes(a.key) ? colors.primaryContainer : colors.surfaceContainerHigh}}>
            <MaterialShape name={a.shape} size={64} color={s.earned.includes(a.key) ? colors.primary : colors.outline} />
          </View>
        )}))} />
      <Snackbar inline open={!!s.snack} action={{label: 'Dismiss', onPress: () => set({snack: null})}} onDismiss={() => set({snack: null})}>{s.snack ?? ''}</Snackbar>
    </ScreenScroll>
  );
}

export function LearnerDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s] = useAppState<LingoState>();
  const id = route.params?.id;
  const p = id === 'you' ? {name: 'You', xp: s.xp, streak: s.streak, league: 'Silver'} : board.find((b) => b.id === id) ?? board[0];
  return (
    <ScreenScroll maxWidth={560}>
      <View style={{alignItems: 'center', gap: 8}}>
        <Deco><Avatar name={p.name} size="xl" /></Deco>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{p.name}</Text>
      </View>
      <View>
        <KV k="League" v={p.league} />
        <KV k="XP" v={String(p.xp)} />
        <KV k="Streak" v={countLabel(p.streak, 'day')} />
        <KV k="Joined" v={f.formatDay(f.daysFromAnchor(-120))} />
      </View>
    </ScreenScroll>
  );
}
