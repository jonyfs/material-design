import React from 'react';
import {Card} from '../../../components/core/Card';
import {DonutChart} from '../../../components/charts/DonutChart';
import {BarChart} from '../../../components/charts/BarChart';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {ScreenScroll, SectionTitle, Grid, useAppState, fixtures as f} from '../../_shared';
import {spendByCategory, weeklySpend} from '../data';

export function Insights() {
  const [range, set] = useAppState<{range: string}, string>((s) => s.range);
  const factor = range === 'month' ? 1 : 0.25;
  const total = spendByCategory.reduce((a, c) => a + c.value, 0) * factor;
  return (
    <ScreenScroll>
      <SegmentedButton segments={[{key: 'week', label: 'Week'}, {key: 'month', label: 'Month'}]} selected={[range]} onChange={(k) => k[0] && set({range: k[0]})} />
      <Grid minItem={320}>
        <Card variant="outlined" style={{padding: 16, gap: 8, alignItems: 'center'}}>
          <SectionTitle>Spending by category</SectionTitle>
          <DonutChart title="Spending by category" slices={spendByCategory.map((c) => ({...c, value: Math.round(c.value * factor)}))} centerLabel="Spent" centerValue={f.money(total).replace('.00', '')} />
        </Card>
        <Card variant="outlined" style={{padding: 16, gap: 8}}>
          <SectionTitle>Weekly trend</SectionTitle>
          <BarChart title="Weekly spending" height={180} labels={weeklySpend.map((w) => w.label)} series={[{label: 'Spent', data: weeklySpend.map((w) => w.value)}]} unit="$" />
        </Card>
      </Grid>
    </ScreenScroll>
  );
}
