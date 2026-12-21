import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {List, ListItem} from '../../../components/collections/List';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Timeline} from '../../../components/collections/Timeline';
import {LineChart} from '../../../components/charts/LineChart';
import {Slider} from '../../../components/forms/Slider';
import {ButtonGroup} from '../../../components/expressive/ButtonGroup';
import {FabMenu} from '../../../components/expressive/FabMenu';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, countLabel, fixtures as f, type Route} from '../../_shared';
import {TYPES, ICON, INTENSITY, avgHr, hrSeries, logic, type WType} from '../data';
import {logWorkout, undoLog} from '../actions';
import type {FitState} from '../state';
import {KV, Muted, Deco} from '../ui';
import {useToast} from '../toast';

export function Workouts() {
  const nav = useAppNav();
  const [s, set] = useAppState<FitState>();
  const {toast, clear} = useToast('workouts');
  const list = s.workouts.filter((w) => !s.filter || w.type === s.filter).sort((a, b) => (s.sort === 'new' ? b.day - a.day : b.minutes - a.minutes));
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={760}>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          {TYPES.map((k) => <Chip key={k} variant="filter" icon={ICON[k]} label={k} selected={s.filter === k} onPress={() => set({filter: s.filter === k ? null : k})} />)}
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap'}}>
          <Muted>Sort by</Muted>
          <ButtonGroup connected>
            <Button variant={s.sort === 'new' ? 'filled' : 'tonal'} size="m" onPress={() => set({sort: 'new'})}>Newest</Button>
            <Button variant={s.sort === 'long' ? 'filled' : 'tonal'} size="m" onPress={() => set({sort: 'long'})}>Longest</Button>
          </ButtonGroup>
        </View>
        <SectionTitle>{countLabel(list.length, 'workout')}</SectionTitle>
        {list.length === 0 ? <Muted>No workouts of this type yet. Use the add button to log one.</Muted> : (
          <Card variant="outlined">
            <List>
              {list.map((w) => (
                <ListItem key={w.id} headline={`${w.type}, ${w.minutes} min`} supporting={`${f.relativeDay(f.daysFromAnchor(w.day))} · ${INTENSITY[w.intensity]} · ${logic.kcal(w.minutes, w.intensity)} kcal${avgHr(w) >= s.hr[0] && avgHr(w) <= s.hr[1] ? ' · In zone' : ''}`}
                  leading={<Deco><Icon name={ICON[w.type]} /></Deco>} onPress={() => nav.push({screen: 'workout', params: {id: w.id}, title: `${w.type} workout`})} />
              ))}
            </List>
          </Card>
        )}
        <Snackbar inline open={!!toast} action={toast?.undo ? {label: 'Undo', onPress: () => undoLog(s, set)} : {label: 'Dismiss', onPress: clear}} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
        <View style={{height: 220}} />
      </ScreenScroll>
      <View style={{position: 'absolute', end: 16, bottom: 16}}>
        <FabMenu open={s.fabOpen} icon={<Icon name="add" />} closeIcon={<Icon name="close" />} onToggle={() => set({fabOpen: !s.fabOpen})}
          items={TYPES.slice(0, 4).map((k) => ({key: k, label: `Log ${k.toLowerCase()}`, icon: <Icon name={ICON[k]} />, onPress: () => logWorkout(s, set, k as WType, 'workouts')}))} />
      </View>
    </View>
  );
}

export function WorkoutDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<FitState>();
  const {toast: dt, clear: dclear} = useToast('workout');
  const w = s.workouts.find((x) => x.id === route.params?.id) ?? s.workouts[0];
  const hr = hrSeries(w);
  const setIntensity = (v: number) => set({workouts: s.workouts.map((x) => (x.id === w.id ? {...x, intensity: Math.round(v) as 1 | 2 | 3} : x))});
  return (
    <ScreenScroll maxWidth={640}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`${w.type}, ${w.minutes} minutes`}</Text>
      <View>
        <KV k="When" v={`${f.formatDay(f.daysFromAnchor(w.day))}, ${w.hour}:00`} />
        <KV k="Intensity" v={INTENSITY[w.intensity]} />
        <KV k="Energy" v={`${logic.kcal(w.minutes, w.intensity)} kcal`} />
      </View>
      <Slider accessibilityLabel="Intensity" min={1} max={3} step={1} value={w.intensity} onValueChange={setIntensity} />
      <Muted>Drag to change how hard it felt. Energy updates with it.</Muted>
      <SectionTitle>Heart rate</SectionTitle>
      <LineChart height={160} area labels={hr.map((_, i) => `${i * 5}m`)} series={[{label: 'Heart rate', data: hr}]} unit=" bpm" title="Heart rate during the workout, demo data" />
      <SectionTitle>Segments</SectionTitle>
      <Timeline events={[
        {key: 'a', title: 'Warm up', time: '5 min', status: 'done', icon: 'self_improvement'},
        {key: 'b', title: 'Main set', time: `${w.minutes - 10} min`, status: 'done', icon: 'bolt'},
        {key: 'c', title: 'Cool down', time: '5 min', status: 'done', icon: 'spa'},
      ]} />
      <Button variant="tonal" size="m" icon={<Icon name="replay" />} onPress={() => { logWorkout(s, set, w.type, 'workout'); }}>Repeat today</Button>
      <Snackbar inline open={!!dt} action={dt?.undo ? {label: 'Undo', onPress: () => undoLog(s, set)} : {label: 'Dismiss', onPress: dclear}} onDismiss={dclear}>{dt?.msg ?? ''}</Snackbar>
    </ScreenScroll>
  );
}
