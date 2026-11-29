import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Chip} from '../../../components/collections/Chip';
import {Grade} from '../../../components/charts/Grade';
import {LollipopChart} from '../../../components/charts/LollipopChart';
import {ScreenScroll, SectionTitle, useAppNav, useAppState} from '../../_shared';
import {board, logic} from '../data';
import type {LingoState} from '../state';
import {Muted} from '../ui';

export function Board() {
  const nav = useAppNav();
  const [w, setW] = React.useState(400);
  const narrow = w < 440;
  const [s, set] = useAppState<LingoState>();
  const mult = s.scope === 'week' ? 1 : 6;
  const rows = [...board.map((b) => ({...b, xp: b.xp * mult})), {id: 'you', name: 'You', xp: s.xp * (s.scope === 'week' ? 1 : 3), streak: s.streak, league: 'Silver'}];
  const sorted = logic.sortRows(rows, s.boardSort, s.boardDir).map((r, i) => ({...r, rank: i + 1}));
  return (
    <ScreenScroll maxWidth={820}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} />
      <View style={{flexDirection: 'row', gap: 8}}>
        <Chip variant="filter" label="This week" selected={s.scope === 'week'} onPress={() => set({scope: 'week'})} />
        <Chip variant="filter" label="All time" selected={s.scope === 'all'} onPress={() => set({scope: 'all'})} />
      </View>
      <SectionTitle>Standings</SectionTitle>
      <Card variant="outlined" style={{padding: 8}}>
        <Grade title="Leaderboard" sortKey={s.boardSort} sortDir={s.boardDir} onSort={(k, d) => set({boardSort: k, boardDir: d})} zebra
          columns={narrow ? [{key: 'rank', label: '#', render: 'number', width: 36}, {key: 'name', label: 'Learner', render: 'text', width: 140}, {key: 'xp', label: 'XP', render: 'number', width: 90}] : [{key: 'rank', label: '#', render: 'number', width: 44}, {key: 'name', label: 'Learner', render: 'text', width: 150}, {key: 'xp', label: 'XP', render: 'bar', width: 140, accent: 'primary'}, {key: 'streak', label: 'Streak', render: 'number', width: 70}]}
          rows={sorted} onRowPress={(r) => nav.push({screen: 'learner', params: {id: r.id}, title: String(r.name)})} />
      </Card>
      <Muted>Select a row to see a learner profile. Sort by any column header.</Muted>
      <SectionTitle>Top five by XP</SectionTitle>
      <Card variant="outlined" style={{padding: 12}}>
        <LollipopChart height={200} unit=" XP" title="Top five learners by XP" rows={logic.sortRows(rows, 'xp', 'desc').slice(0, 5).map((r) => ({label: r.name, value: r.xp}))} />
      </Card>
    </ScreenScroll>
  );
}
