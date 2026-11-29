import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {LineChart} from '../../../components/charts/LineChart';
import {RadarChart} from '../../../components/charts/RadarChart';
import {HexbinChart} from '../../../components/charts/HexbinChart';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {ScreenScroll, SectionTitle, Grid, useAppState, fixtures as f} from '../../_shared';
import {TYPES, hexPoints, logic} from '../data';
import type {FitState} from '../state';
import {Muted} from '../ui';

export function Progress() {
  const [s, set] = useAppState<FitState>();
  const span = s.range === 'week' ? 7 : 14;
  const days = Array.from({length: span}, (_, i) => -(span - 1 - i));
  const data = days.map((d) => s.workouts.filter((w) => w.day === d).reduce((a, w) => a + w.minutes, 0));
  const labels = days.map((d) => f.formatDay(f.daysFromAnchor(d)).split(',')[0]);
  const inRange = s.workouts.filter((w) => w.day > -span);
  const totals = logic.weekTotals(inRange);
  const total = data.reduce((a, b) => a + b, 0);
  return (
    <ScreenScroll maxWidth={960}>
      <View style={{flexDirection: 'row', gap: 8}}>
        <ToggleButton variant="tonal" size="s" selected={s.range === 'week'} onChange={() => set({range: 'week'})}>7 days</ToggleButton>
        <ToggleButton variant="tonal" size="s" selected={s.range === 'month'} onChange={() => set({range: 'month'})}>14 days</ToggleButton>
      </View>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <DataReadout label="Active minutes" value={total} unit="min" accent="primary" />
        <DataReadout label="Workouts" value={inRange.length} accent="secondary" />
      </View>
      <SectionTitle>Active minutes per day</SectionTitle>
      <Card variant="outlined" style={{padding: 12}}>
        <LineChart height={180} area curve="smooth" labels={labels} series={[{label: 'Minutes', data}]} unit=" min" title={`Active minutes over the last ${span} days`} />
      </Card>
      <Grid minItem={300}>
        <Card variant="outlined" style={{padding: 12, alignItems: 'center', gap: 8}}>
          <SectionTitle>Balance by type</SectionTitle>
          <RadarChart axes={[...TYPES]} size={240} title="Minutes by workout type" series={[{label: 'Minutes', data: TYPES.map((k) => totals[k] || 0)}]} />
        </Card>
        <Card variant="outlined" style={{padding: 12, gap: 8}}>
          <SectionTitle>When you train</SectionTitle>
          <HexbinChart height={220} points={hexPoints} title="Training hour against duration, demo data" />
          <Muted>Darker cells mean more sessions at that hour and length.</Muted>
        </Card>
      </Grid>
    </ScreenScroll>
  );
}
