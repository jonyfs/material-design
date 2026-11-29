import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Chip} from '../../../components/collections/Chip';
import {Checkbox} from '../../../components/forms/Checkbox';
import {ChipInput} from '../../../components/forms/ChipInput';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {Grid, ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {L, TEAM, member, epicName, TODAY_DAY, type S, type Task} from '../data';

export function TaskDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const t = s.tasks.find((x) => x.id === route.params?.id) ?? s.tasks[0];
  const col = L.COLUMNS.find((c) => c.id === t.status)!;
  const move = (d: number) => { const r = L.moveTask(s.tasks, t.id, d, TODAY_DAY); set(r.error ? {note: r.error} : {tasks: r.tasks, note: null, last: null}); };
  return (
    <ScreenScroll maxWidth={560}>
      <Breadcrumbs items={[{label: 'Board', onPress: () => nav.back()}, {label: t.id}]} />
      <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{t.title}</Text>
      <Grid minItem={120}>
        <DataReadout label="Column" value={col.label} size="sm" />
        <DataReadout label="Points" value={t.points} size="sm" accent="secondary" />
        <DataReadout label="Owner" value={member(t.assignee).first} size="sm" accent="tertiary" />
      </Grid>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Epic: ${epicName(t.epic)}`}</Text>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Labels: ${t.labels.join(', ')}`}</Text>
      {s.note ? <Banner tone="warning" onDismiss={() => set({note: null})}>{s.note}</Banner> : null}
      <Checkbox checked={t.status === 'done'} accessibilityLabel={`Mark as done, ${t.id}`} onChange={(c) => { let tasks = s.tasks; for (let i = 0; i < 4 && tasks.find((x) => x.id === t.id)!.status !== (c ? 'done' : 'todo'); i++) { const r = L.moveTask(tasks, t.id, c ? 1 : -1, TODAY_DAY); if (r.error) { set({note: r.error}); return; } tasks = r.tasks; } set({tasks, note: null, last: null}); }} />
      <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>Mark as done</Text>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" disabled={t.status === 'todo'} onPress={() => move(-1)}>Move back</Button>
        <Button variant="filled" size="m" disabled={t.status === 'done'} onPress={() => move(1)}>Move forward</Button>
      </View>
    </ScreenScroll>
  );
}

export function NewTask() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const [d, setD] = React.useState({title: '', points: 3, assignee: '', epic: 'e1', labels: [] as string[]});
  const [errors, setErrors] = React.useState<string[]>([]);
  const save = () => {
    const errs = L.validateTask(d);
    setErrors(errs);
    if (errs.length) return;
    const id = L.nextId(s.tasks);
    const task: Task = {id, title: d.title.trim(), status: 'todo', points: d.points, assignee: d.assignee, labels: d.labels.length ? d.labels : ['feature'], epic: d.epic, doneDay: null};
    set({tasks: [...s.tasks, task], order: [...s.order, id], column: 'todo', note: null, last: null});
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={560}>
      <TextField variant="outlined" label="Title" value={d.title} error={errors[0] === 'Give the task a title.'} errorText="Give the task a title." onChangeText={(t) => setD({...d, title: t})} />
      <Select label="Assignee" value={d.assignee} placeholder="Choose a person" error={errors[0] === 'Choose an assignee.'} errorText="Choose an assignee." options={TEAM.map((m) => ({label: m.name, value: m.id}))} onChange={(v) => setD({...d, assignee: v})} />
      <Select label="Epic" value={d.epic} options={L.EPICS.map((e) => ({label: e.name, value: e.id}))} onChange={(v) => setD({...d, epic: v})} />
      <NumberStepper label="Points" value={d.points} min={0} max={13} step={1} onChange={(v) => setD({...d, points: v})} />
      <ChipInput label="Labels" placeholder="bug, ux, feature" value={d.labels} max={3} validate={(t) => L.LABELS.includes(t)} supporting="Known labels: bug, feature, ux, tech debt" onChange={(v) => setD({...d, labels: v})} />
      {errors.length ? <Banner tone="error">{errors[0]}</Banner> : null}
      <Button variant="filled" size="m" onPress={save}>Create task</Button>
    </ScreenScroll>
  );
}
