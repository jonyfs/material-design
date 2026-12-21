import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Avatar} from '../../../components/core/Avatar';
import {Badge} from '../../../components/core/Badge';
import {Icon} from '../../../components/core/Icon';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Checkbox} from '../../../components/forms/Checkbox';
import {ChipInput} from '../../../components/forms/ChipInput';
import {Select} from '../../../components/forms/Select';
import {Menu} from '../../../components/navigation/Menu';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {ScreenScroll, useAppNav, useAppState, countLabel} from '../../_shared';
import {Deco, WithOverlay} from '../../_shared';
import {L, ASSIGNEES, member, TODAY_DAY, type S, type Task} from '../data';

export function backlogOf(s: S): Task[] {
  const todo = s.tasks.filter((t) => t.status === 'todo');
  const ranked = s.order.map((id) => todo.find((t) => t.id === id)).filter(Boolean) as Task[];
  return [...ranked, ...todo.filter((t) => !s.order.includes(t.id))];
}

export function Backlog() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const ranked = backlogOf(s);
  const ids = ranked.map((t) => t.id);
  const list = L.filterTasks(ranked, {assignee: s.assignee, labels: s.labels});
  const total = list.reduce((a, t) => a + t.points, 0);
  const vis = list.map((t) => t.id);
  const shift = (id: string, dir: number) => set({order: L.reorderVisible(ids, vis, id, dir), last: null});
  const start = () => {
    let tasks = s.tasks, err: string | undefined;
    const picked = s.picked.filter((id) => vis.includes(id));
    for (const id of picked) { const r = L.moveTask(tasks, id, 1, TODAY_DAY); if (r.error) { err = r.error; break; } tasks = r.tasks; }
    set({tasks, last: null, picked: err ? picked.filter((id) => tasks.find((t) => t.id === id)?.status === 'todo') : s.picked.filter((id) => !vis.includes(id)), note: err ?? null});
  };
  return (
    <WithOverlay overlay={
      <SideSheet open={s.sheet} variant="modal" width={280} headline="Backlog filters" onDismiss={() => set({sheet: false})}
        actions={<><Button variant="text" size="m" onPress={() => set({assignee: 'all', labels: []})}>Reset</Button><Button variant="filled" size="m" onPress={() => set({sheet: false})}>Done</Button></>}>
        <View style={{gap: 16}}>
          <Select label="Assignee" value={s.assignee} options={ASSIGNEES} onChange={(v) => set({assignee: v})} />
          <ChipInput label="Labels" placeholder="bug, ux, feature" value={s.labels} max={4} validate={(t) => L.LABELS.includes(t)} supporting="Known labels: bug, feature, ux, tech debt" onChange={(v) => set({labels: v})} />
        </View>
      </SideSheet>
    }>
      <ScreenScroll maxWidth={800}>
        {s.note ? <Banner tone="warning" onDismiss={() => set({note: null})}>{s.note}</Banner> : null}
        <View style={{flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
          <Button variant="tonal" size="m" onPress={() => set({sheet: true})}>{`Filters${s.labels.length || s.assignee !== 'all' ? ' on' : ''}`}</Button>
          <Button variant="filled" size="m" disabled={s.picked.filter((id) => vis.includes(id)).length === 0} onPress={start}>{`Start ${s.picked.filter((id) => vis.includes(id)).length} selected`}</Button>
          <Button variant="text" size="m" onPress={() => set({menu: s.menu === 'bulk' ? null : 'bulk'})}>Selection menu</Button>
        </View>
        <Menu open={s.menu === 'bulk'} accessibilityLabel="Selection menu" onDismiss={() => set({menu: null})}
          options={[{key: 'all', label: 'Select all shown'}, {key: 'none', label: 'Clear selection', disabled: s.picked.length === 0}, {key: 'new', label: 'Create a task', divider: true}]}
          onSelect={(k) => { set({menu: null, ...(k === 'all' ? {picked: list.map((t) => t.id)} : k === 'none' ? {picked: []} : {})}); if (k === 'new') nav.push({screen: 'new-task', title: 'New task'}); }} />
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${countLabel(list.length, 'task')}, ${countLabel(total, 'point')}. Use the arrows to change the rank.`}</Text>
        {list.length === 0 ? <EmptyState compact variant="noResults" headline="The backlog is empty" body="Nothing matches the filters." action={{label: 'Reset filters', onPress: () => set({assignee: 'all', labels: []})}} /> : (
          <Card variant="outlined">
            {list.map((t, i) => {
              return (
                <View key={t.id}>
                  {i > 0 ? <Divider /> : null}
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8, minHeight: 64}}>
                    <Checkbox checked={s.picked.includes(t.id)} accessibilityLabel={`Select ${t.id}`} onChange={(c) => set({picked: c ? [...s.picked, t.id] : s.picked.filter((x) => x !== t.id)})} />
                    <Deco><Avatar name={member(t.assignee).name} size="s" /></Deco>
                    <View style={{flex: 1, paddingHorizontal: 8}}>
                      <Button variant="text" size="m" align="start" onPress={() => nav.push({screen: 'task', params: {id: t.id}, title: t.id})}>{`${t.id} ${t.title}`}</Button>
                      <Text style={[typescale.labelSmall, {color: colors.onSurfaceVariant, paddingStart: 12}]}>{`${t.points} ${t.points === 1 ? 'point' : 'points'} · ${t.labels[0]}`}</Text>
                    </View>
                    <IconButton size={48} icon={<Icon name="arrow_upward" />} disabled={vis.indexOf(t.id) === 0} accessibilityLabel={`Move ${t.id} up`} onPress={() => shift(t.id, -1)} />
                    <IconButton size={48} icon={<Icon name="arrow_downward" />} disabled={vis.indexOf(t.id) === vis.length - 1} accessibilityLabel={`Move ${t.id} down`} onPress={() => shift(t.id, 1)} />
                  </View>
                </View>
              );
            })}
          </Card>
        )}
      </ScreenScroll>
    </WithOverlay>
  );
}
