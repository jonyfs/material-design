import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Fab} from '../../../components/buttons/Fab';
import {Icon} from '../../../components/core/Icon';
import {Tabs} from '../../../components/navigation/Tabs';
import {CircularProgress} from '../../../components/collections/CircularProgress';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Timeline} from '../../../components/collections/Timeline';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, countLabel} from '../../_shared';
import {tasksOn, toggleDone, dayLabel} from '../data';
import {Choice, Toast, type PawState} from '../ui';

const DAYS = [{key: '0', label: 'Today'}, {key: '1', label: 'Tomorrow'}, {key: '2', label: 'In 2 days'}];

export function Care() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const day = Number(s.careDay);
  const list = tasksOn(s.tasks.filter((t) => s.carePet === 'all' || t.petId === s.carePet), day, s.done);
  const doneCount = list.filter((t) => t.done).length;
  const firstOpen = list.findIndex((t) => !t.done);
  const petName = (id: string) => s.pets.find((p) => p.id === id)?.name ?? '';
  return (
    <View style={{flex: 1}}>
    <ScreenScroll maxWidth={680}>
      <Tabs tabs={DAYS} activeKey={s.careDay} onChange={(k) => set({careDay: k})} />
      <Select label="Pet" value={s.carePet} options={[{label: 'All pets', value: 'all'}, ...s.pets.map((p) => ({label: p.name, value: p.id}))]} onChange={(v) => set({carePet: v})} />
      <Card variant="filled" style={{flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16}}>
        <CircularProgress value={list.length ? doneCount / list.length : 0} size={56} accessibilityLabel={`${doneCount} of ${countLabel(list.length, 'task')} done`} />
        <View style={{flex: 1}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{doneCount} of {list.length} done</Text>
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{dayLabel(day)}</Text>
        </View>
      </Card>
      {list.length ? (
        <>
          <Timeline events={list.map((t, i) => ({key: t.id, title: `${t.title} (${petName(t.petId)})`, time: t.time, status: t.done ? 'done' as const : i === firstOpen ? 'current' as const : 'upcoming' as const}))} />
          <SectionTitle>Mark as done</SectionTitle>
          {list.map((t) => (
            <Choice key={t.id} kind="check" label={`${t.title}, ${petName(t.petId)}`} hint={t.time} selected={t.done}
              onChange={() => set({done: toggleDone(s.done, t.id, day), toast: t.done ? `${t.title} reopened` : `${t.title} done`})} />
          ))}
        </>
      ) : <EmptyState icon="event_available" headline="Nothing scheduled" body="Add a task to keep feeding, walks and treatments on track." action={{label: 'Add a task', onPress: () => nav.push({screen: 'task', title: 'New task'})}} />}
      <Toast />
      <View style={{height: 72}} />
    </ScreenScroll>
    {/* The action lives in the screen, not in the shell fab: the shell hides its fab while a screen is open, which
        would remove the element that should get focus back. This one stays mounted (the section is only hidden). */}
    <Fab variant="primary" icon={<Icon name="add_task" />} accessibilityLabel="Add task" style={{position: 'absolute', end: 16, bottom: 16}} onPress={() => nav.push({screen: 'task', title: 'New task'})} />
    </View>
  );
}

export function AddTask() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PawState>();
  const d = s.taskDraft;
  const patch = (p: Partial<typeof d>) => set({taskDraft: {...d, error: '', ...p}});
  const save = () => {
    if (d.title.trim().length < 3) return set({taskDraft: {...d, error: 'Enter a task name with at least 3 letters'}});
    set({tasks: [...s.tasks, {id: `t${s.tasks.length + 1}`, petId: d.petId, title: d.title.trim(), time: d.time, start: Number(s.careDay), every: Number(d.every)}],
      taskDraft: {...d, title: '', error: ''}, toast: `${d.title.trim()} added to the schedule`});
    nav.back();
  };
  const times = ['07:00', '08:00', '12:00', '16:00', '18:00', '20:00'];
  return (
    <ScreenScroll maxWidth={520}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>The task starts on {dayLabel(Number(s.careDay))}.</Text>
      <TextField variant="outlined" label="Task" value={d.title} error={!!d.error} errorText={d.error} onChangeText={(v) => patch({title: v})} />
      <Select label="Pet" value={d.petId} options={s.pets.map((p) => ({label: p.name, value: p.id}))} onChange={(v) => patch({petId: v})} />
      <Select label="Time" value={d.time} options={times.map((t) => ({label: t, value: t}))} onChange={(v) => patch({time: v})} />
      <Select label="Repeats" value={d.every} options={[{label: 'Every day', value: '1'}, {label: 'Every 2 days', value: '2'}, {label: 'Every week', value: '7'}, {label: 'Every month', value: '30'}]} onChange={(v) => patch({every: v})} />
      <Button variant="filled" size="m" onPress={save}>Add task</Button>
    </ScreenScroll>
  );
}
