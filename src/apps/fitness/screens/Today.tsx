import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {Snackbar} from '../../../components/collections/Snackbar';
import {GoalRing} from '../ring';
import {Countdown} from '../../../components/collections/Countdown';
import {GlassSurface} from '../../../components/futurist/GlassSurface';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {DockedToolbar} from '../../../components/expressive/DockedToolbar';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {SplitButton} from '../../../components/expressive/SplitButton';
import {Menu} from '../../../components/navigation/Menu';
import {ScreenScroll, SectionTitle, Placeholder, useAppNav, useAppState} from '../../_shared';
import {TYPES, ICON, logic, type WType} from '../data';
import {logWorkout, undoLog} from '../actions';
import {todayStats, type FitState} from '../state';
import {Muted} from '../ui';
import {useToast} from '../toast';

const METRICS = {steps: {label: 'Steps', unit: 'steps'}, kcal: {label: 'Calories', unit: 'kcal'}, min: {label: 'Minutes', unit: 'min'}} as const;

export function Today() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<FitState>();
  const {toast, clear} = useToast('today');
  const t = todayStats(s.workouts);
  const goals = {steps: s.stepGoal, kcal: 1900, min: Math.round(s.weekGoal / 5)};
  const value = {steps: t.steps, kcal: t.kcal, min: t.min}[s.metric];
  const pct = logic.goalPct(value, goals[s.metric]);
  const active = [...new Set(s.workouts.map((w) => w.day))];
  const startRest = () => set({restEnd: Date.now() + 60000}); // wall clock on purpose: Countdown counts real seconds
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={760}>
        <View style={{borderRadius: 28, overflow: 'hidden'}}>
          <Placeholder seed="pulse-hero" height={320} radius={28} />
          <View style={{position: 'absolute', left: 12, right: 12, top: 12, bottom: 12, justifyContent: 'center'}}>
            <GlassSurface style={{padding: 16, alignItems: 'center', gap: 12}}>
              <GoalRing pct={pct} size={132} strokeWidth={12} label={`${METRICS[s.metric].label}: percent of the daily goal`} />
              <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`${value.toLocaleString('en-US')} ${METRICS[s.metric].unit}`}</Text>
              <Text style={[typescale.bodySmall, {color: colors.onSurface}]}>{`${pct}% of today's goal`}</Text>
            </GlassSurface>
          </View>
        </View>
        <DockedToolbar>
          {(Object.keys(METRICS) as (keyof typeof METRICS)[]).map((k) => (
            <ToggleButton key={k} variant="tonal" size="s" selected={s.metric === k} onChange={() => set({metric: k})}>{METRICS[k].label}</ToggleButton>
          ))}
        </DockedToolbar>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <DataReadout label="Calories" value={t.kcal.toLocaleString('en-US')} unit="kcal" accent="primary" trend={{direction: 'up', label: '+4% vs yesterday'}} />
          <DataReadout label="Active" value={t.min} unit="min" accent="secondary" />
          <DataReadout label="Resting heart rate" value={58} unit="bpm" accent="tertiary" />
        </View>
        <View style={{flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
          <Chip variant="assist" icon="local_fire_department" label={`${logic.streak(active)} day streak`} onPress={() => nav.select('progress')} />
          <Chip variant="assist" icon="flag" label={`Goal ${goals[s.metric].toLocaleString('en-US')} ${METRICS[s.metric].unit}`} onPress={() => nav.select('goals')} />
        </View>
        <SectionTitle>Quick log</SectionTitle>
        <View>
          <SplitButton label="Log a run" icon={<Icon name="directions_run" />} open={s.splitOpen} onPress={() => logWorkout(s, set, 'Run', 'today')} onToggle={() => set({splitOpen: !s.splitOpen})} />
          <Menu open={s.splitOpen} accessibilityLabel="Choose a workout type" options={TYPES.map((k) => ({key: k, label: k, icon: <Icon name={ICON[k]} />}))}
            onSelect={(k) => logWorkout(s, set, k as WType, 'today')} onDismiss={() => set({splitOpen: false})} />
        </View>
        <SectionTitle>Rest timer</SectionTitle>
        <Card variant="outlined" style={{padding: 16, gap: 12}}>
          {s.restEnd ? (
            <>
              <Countdown endsAt={s.restEnd} duration={60} warnBelow={10} onExpired={() => set({restEnd: null, toast: {screen: 'today', msg: 'Rest is over. Next set.'}})} />
              <Button variant="outlined" size="m" onPress={() => set({restEnd: null})}>Stop timer</Button>
            </>
          ) : (
            <>
              <Muted>Take 60 seconds between sets.</Muted>
              <Button variant="tonal" size="m" icon={<Icon name="timer" />} onPress={startRest}>Start 60 s rest</Button>
            </>
          )}
        </Card>
        <Snackbar inline open={!!toast} action={toast?.undo ? {label: 'Undo', onPress: () => undoLog(s, set)} : {label: 'Dismiss', onPress: clear}} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
      </ScreenScroll>
    </View>
  );
}
