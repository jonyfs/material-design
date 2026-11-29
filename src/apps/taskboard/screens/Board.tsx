import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Avatar} from '../../../components/core/Avatar';
import {Badge} from '../../../components/core/Badge';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Chip} from '../../../components/collections/Chip';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Select} from '../../../components/forms/Select';
import {Tabs} from '../../../components/navigation/Tabs';
import {CommandPalette} from '../../../components/navigation/CommandPalette';
import {Toolbar} from '../../../components/expressive/Toolbar';
import {Grid, ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {Deco, WithOverlay} from '../../_shared';
import {L, ASSIGNEES, member, TODAY_DAY, epicName, type S, type Task} from '../data';

export function TaskCard({t, onMove, labels = [], onLabel}: {t: Task; onMove?: (dir: number) => void; labels?: string[]; onLabel?: (l: string) => void}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const idx = L.COLUMNS.findIndex((c) => c.id === t.status);
  return (
    <Card variant="outlined" style={{padding: 12, gap: 8}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        <Deco><Avatar name={member(t.assignee).name} size="s" /></Deco>
        <Button variant="text" size="m" style={{flexShrink: 1}} onPress={() => nav.push({screen: 'task', params: {id: t.id}, title: t.id})}>{`${t.id} ${t.title}`}</Button>
      </View>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
        <Chip variant="filter" label={t.labels[0]} selected={labels.includes(t.labels[0])} onPress={() => onLabel?.(t.labels[0])} />
        <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{`${t.points} ${t.points === 1 ? 'point' : 'points'} · ${epicName(t.epic)}`}</Text>
      </View>
      {onMove ? (
        <View style={{flexDirection: 'row', gap: 4, justifyContent: 'flex-end'}}>
          <IconButton size={48} variant="tonal" icon={<Icon name="arrow_back" />} disabled={idx === 0} accessibilityLabel={`Move ${t.id} to ${L.COLUMNS[Math.max(0, idx - 1)].label}`} onPress={() => onMove(-1)} />
          <IconButton size={48} variant="tonal" icon={<Icon name="arrow_forward" />} disabled={idx === L.COLUMNS.length - 1} accessibilityLabel={`Move ${t.id} to ${L.COLUMNS[Math.min(3, idx + 1)].label}`} onPress={() => onMove(1)} />
        </View>
      ) : null}
    </Card>
  );
}

export function Board() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const visible = L.filterTasks(s.tasks, {assignee: s.assignee, labels: s.labels, query: s.query});
  const col = visible.filter((t) => t.status === s.column);
  const doing = s.tasks.filter((t) => t.status === 'doing').length;
  const move = (id: string, dir: number) => {
    const r = L.moveTask(s.tasks, id, dir, TODAY_DAY);
    if (r.error) return set({note: r.error});
    const to = r.tasks.find((t) => t.id === id)!.status;
    const before = s.tasks.find((t) => t.id === id)!;
    set({tasks: r.tasks, last: {id, from: before.status, to, prevDone: before.doneDay}, note: null});
  };
  const undo = () => {
    if (!s.last) return;
    const r = L.undoMove(s.tasks, s.last);
    set(r.error ? {note: r.error, last: null} : {tasks: r.tasks, last: null, note: null});
  };
  const commands = [
    {id: 'new', label: 'Create a task', group: 'Actions', icon: 'add', run: () => nav.push({screen: 'new-task', title: 'New task'})},
    {id: 'bugs', label: 'Show only bugs', group: 'Filters', icon: 'bug_report', run: () => set({labels: ['bug']})},
    {id: 'clear', label: 'Clear filters', group: 'Filters', icon: 'filter_alt_off', run: () => set({labels: [], assignee: 'all', query: ''})},
    {id: 'back', label: 'Open the backlog', group: 'Go to', icon: 'list', run: () => nav.select('backlog')},
    {id: 'rep', label: 'Open reports', group: 'Go to', icon: 'monitoring', run: () => nav.select('reports')},
  ];
  return (
    <WithOverlay overlay={<CommandPalette open={s.palette} onClose={() => set({palette: false})} commands={commands} placeholder="Type a command" emptyText="No command found" />}>
      <ScreenScroll maxWidth={1000}>
        <Toolbar>
          <Button variant="text" size="m" onPress={() => nav.push({screen: 'new-task', title: 'New task'})}>New task</Button>
          <Button variant="text" size="m" onPress={() => set({palette: true})}>Quick actions</Button>
          <Button variant="text" size="m" disabled={!s.last} onPress={undo}>Undo move</Button>
        </Toolbar>
        <Grid minItem={220}>
          <Select label="Assignee" value={s.assignee} options={ASSIGNEES} onChange={(v) => set({assignee: v})} />
          <View style={{gap: 6}}>
            <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>Labels</Text>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              {L.LABELS.map((l) => <Chip key={l} variant="filter" label={l} selected={s.labels.includes(l)} onPress={() => set({labels: s.labels.includes(l) ? s.labels.filter((x) => x !== l) : [...s.labels, l]})} />)}
            </View>
          </View>
        </Grid>
        <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{`In progress ${doing} of ${L.WIP_LIMIT}`}</Text>
        <LinearProgress value={doing / L.WIP_LIMIT} accessibilityLabel="Work in progress limit used" />
        {s.note ? <Banner tone="warning" onDismiss={() => set({note: null})}>{s.note}</Banner> : null}
        <Tabs variant="secondary" scrollable tabs={L.COLUMNS.map((c) => ({key: c.id, label: `${c.label} ${visible.filter((t) => t.status === c.id).length}`}))} activeKey={s.column} onChange={(k) => set({column: k})} />
        {col.length === 0 ? (
          <EmptyState compact variant="noResults" headline="Nothing in this column" body="Move a task here, or clear the filters." action={{label: 'Clear filters', onPress: () => set({labels: [], assignee: 'all', query: ''})}} />
        ) : (
          <Grid minItem={280}>{col.map((t) => <TaskCard key={t.id} t={t} labels={s.labels} onMove={(d) => move(t.id, d)} onLabel={(l) => set({labels: s.labels.includes(l) ? s.labels.filter((x) => x !== l) : [...s.labels, l]})} />)}</Grid>
        )}
        <Snackbar inline open={!!s.last} action={{label: 'Undo', onPress: undo}} onDismiss={() => set({last: null})}>{s.last ? `${s.last.id} moved to ${L.COLUMNS.find((c) => c.id === s.last!.to)!.label}` : ''}</Snackbar>
      </ScreenScroll>
    </WithOverlay>
  );
}
