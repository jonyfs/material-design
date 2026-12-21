import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Avatar} from '../../../components/core/Avatar';
import {Badge} from '../../../components/core/Badge';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {List, ListItem} from '../../../components/collections/List';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Breadcrumbs} from '../../../components/navigation/Breadcrumbs';
import {TimelineChart} from '../../../components/charts/TimelineChart';
import {StackedAreaChart} from '../../../components/charts/StackedAreaChart';
import {LineChart} from '../../../components/charts/LineChart';
import {CirclePackChart} from '../../../components/charts/CirclePackChart';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {Grid, ScreenScroll, SectionTitle, useAppNav, useAppState, countLabel, type Route} from '../../_shared';
import {Panel, Deco} from '../../_shared';
import {L, TEAM, member, epicName, TODAY_DAY, type S} from '../data';

export function Timeline() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const max = L.visibleWeeks(s.zoom) - 1;
  const shown = s.milestones.filter((m) => m.week <= max);
  const shift = (id: string, d: number) => set({milestones: L.shiftMilestone(s.milestones, id, d) as S['milestones']});
  return (
    <ScreenScroll maxWidth={900}>
      <SegmentedButton accessibilityLabel="Zoom" segments={[{key: 'month', label: 'First 5 weeks'}, {key: 'quarter', label: 'Quarter'}]} selected={[s.zoom]} onChange={(k) => k[0] && set({zoom: k[0] as S['zoom']})} />
      <Panel title="Milestones" summary={`${shown.length} of ${s.milestones.length} milestones in view.`}>
        <TimelineChart events={shown.map((m) => ({label: m.label, at: m.week, kind: 'milestone' as const}))} min={0} max={max} height={130}
          ticks={Array.from({length: max + 1}, (_, i) => ({label: `W${i + 1}`, at: i})).filter((_, i) => i % (max > 6 ? 2 : 1) === 0)} title="Milestones by week" accessibilityLabel={`${countLabel(shown.length, 'milestone')} across ${max + 1} weeks`} />
      </Panel>
      <SectionTitle>Epics</SectionTitle>
      {L.EPICS.map((e) => {
        const p = L.epicProgress(s.tasks, e.id) as {done: number; total: number; pct: number};
        return (
          <Card key={e.id} variant="outlined" style={{padding: 16, gap: 8}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{e.name}</Text>
            <LinearProgress value={p.pct} accessibilityLabel={`${e.name} progress`} />
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${p.done} of ${p.total} points done`}</Text>
            {s.milestones.filter((m) => m.epic === e.id).map((m) => (
              <View key={m.id} style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>{`${m.label}, week ${m.week + 1}`}</Text>
                <IconButton size={48} icon={<Icon name="remove" />} disabled={m.week === 0} accessibilityLabel={`Move ${m.label} one week earlier`} onPress={() => shift(m.id, -1)} />
                <IconButton size={48} icon={<Icon name="add" />} disabled={m.week === 13} accessibilityLabel={`Move ${m.label} one week later`} onPress={() => shift(m.id, 1)} />
              </View>
            ))}
          </Card>
        );
      })}
    </ScreenScroll>
  );
}

export function Reports() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const total = s.tasks.reduce((a, t) => a + t.points, 0);
  const b = L.burndown(s.tasks as never, 7) as {ideal: number[]; actual: number[]};
  const open = s.tasks.filter((t) => t.status !== 'done');
  const cnt = (c: string) => open.filter((t) => t.status === c).length;
  const days = Array.from({length: TODAY_DAY + 1}, (_, d) => d);
  const share = (c: string, d: number) => Math.round((open.length ? (b.actual[d] * cnt(c)) / open.length : 0) * 10) / 10;
  const flow = ['todo', 'doing', 'review'].map((c) => ({label: L.COLUMNS.find((x) => x.id === c)!.label, data: days.map((d) => share(c, d))}))
    .concat([{label: 'Done', data: days.map((d) => total - b.actual[d])}]);
  const groups = s.range === 'epic' ? L.EPICS.map((e) => ({label: e.name, value: s.tasks.filter((t) => t.epic === e.id).reduce((a, t) => a + t.points, 0)}))
    : L.LABELS.map((l) => ({label: l, value: s.tasks.filter((t) => t.labels.includes(l)).reduce((a, t) => a + t.points, 0)}));
  const done = total - b.actual[TODAY_DAY];
  return (
    <ScreenScroll maxWidth={900}>
      <Grid minItem={140}>
        <DataReadout label="Total points" value={total} size="sm" />
        <DataReadout label="Done" value={done} size="sm" accent="secondary" trend={{direction: b.actual[TODAY_DAY] <= b.ideal[TODAY_DAY] ? 'up' : 'down', label: b.actual[TODAY_DAY] <= b.ideal[TODAY_DAY] ? 'ahead of plan' : 'behind plan'}} />
        <DataReadout label="Open tasks" value={open.length} size="sm" accent="tertiary" />
      </Grid>
      <Panel title="Burndown" summary={`${countLabel(b.actual[TODAY_DAY], 'point')} left on day ${TODAY_DAY}; the plan says ${b.ideal[TODAY_DAY].toFixed(1)}.`}>
        <LineChart series={[{label: 'Plan', data: b.ideal.slice(0, TODAY_DAY + 1)}, {label: 'Actual', data: b.actual.slice(0, TODAY_DAY + 1)}]} labels={days.map((d) => `D${d}`)} height={190} distinguishBy="color+dash" title="Sprint burndown, points remaining"
          accessibilityLabel={`Burndown: ${countLabel(b.actual[TODAY_DAY], 'point remains', 'points remain')} on day ${TODAY_DAY}, plan is ${b.ideal[TODAY_DAY].toFixed(1)}`} />
      </Panel>
      <Panel title="Flow" summary="Done grows as tasks finish; the rest is spread over the open columns.">
        <StackedAreaChart series={flow} labels={days.map((d) => `D${d}`)} height={190} title="Cumulative flow" accessibilityLabel={`Cumulative flow over ${days.length} days, ${countLabel(done, 'point')} done`} />
      </Panel>
      <Panel title="Where the points are" summary="Bubble size is story points."
        action={<SegmentedButton accessibilityLabel="Group by" segments={[{key: 'epic', label: 'Epic'}, {key: 'label', label: 'Label'}]} selected={[s.range]} onChange={(k) => k[0] && set({range: k[0] as S['range']})} />}>
        <View style={{alignItems: 'center'}}><CirclePackChart nodes={groups} size={240} title={`Points by ${s.range}`} accessibilityLabel={`Points by ${s.range}: ${groups.map((g) => `${g.label} ${g.value}`).join(', ')}`} /></View>
      </Panel>
    </ScreenScroll>
  );
}

export function Team() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s] = useAppState<S>();
  return (
    <ScreenScroll maxWidth={720}>
      <Card variant="outlined">
        <List>
          {TEAM.map((m) => {
            const mine = s.tasks.filter((t) => t.assignee === m.id && t.status !== 'done');
            const load = mine.filter((t) => t.status === 'doing' || t.status === 'review').reduce((a, t) => a + t.points, 0);
            return (
              <ListItem key={m.id} headline={m.name} supporting={`${countLabel(mine.length, 'open task')} · ${load} of 13 points in flight`} leading={<Deco><Avatar name={m.name} size="m" /></Deco>}
                trailing={<Badge count={mine.length} label="open tasks" />} onPress={() => nav.push({screen: 'member', params: {id: m.id}, title: m.name})} />
            );
          })}
        </List>
      </Card>
    </ScreenScroll>
  );
}

export function MemberDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s] = useAppState<S>();
  const m = member(String(route.params?.id));
  const mine = s.tasks.filter((t) => t.assignee === m.id);
  const load = mine.filter((t) => t.status === 'doing' || t.status === 'review').reduce((a, t) => a + t.points, 0);
  return (
    <ScreenScroll maxWidth={560}>
      <Breadcrumbs items={[{label: 'Team', onPress: () => nav.back()}, {label: m.name}]} />
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <Deco><Avatar name={m.name} size="l" /></Deco>
        <View style={{flexShrink: 1}}>
          <Text accessibilityRole="header" style={[typescale.titleLarge, {color: colors.onSurface}]}>{m.name}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${load} of 13 points in flight`}</Text>
        </View>
      </View>
      <LinearProgress value={Math.min(1, load / 13)} accessibilityLabel={`${m.first} capacity used`} />
      {mine.map((t) => <Button key={t.id} variant="outlined" size="m" align="start" onPress={() => nav.push({screen: 'task', params: {id: t.id}, title: t.id})}>{`${t.id} ${t.title}, ${L.COLUMNS.find((c) => c.id === t.status)!.label}`}</Button>)}
    </ScreenScroll>
  );
}
