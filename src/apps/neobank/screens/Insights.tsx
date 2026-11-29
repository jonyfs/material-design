import React from 'react';
import {Card} from '../../../components/core/Card';
import {DonutChart} from '../../../components/charts/DonutChart';
import {BarChart} from '../../../components/charts/BarChart';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {ScreenScroll, SectionTitle, Grid, useAppState, fixtures as f} from '../../_shared';
import {spendByCategory, trend, type Range} from '../data';

export function Insights() {
  const [range, set] = useAppState<{range: Range}, Range>((s) => s.range);
  const slices = spendByCategory(range);
  const bars = trend(range);
  const total = slices.reduce((a, c) => a + c.value, 0);
  return (
    <ScreenScroll>
      <SegmentedButton segments={[{key: 'week', label: 'Week'}, {key: 'month', label: 'Month'}]} selected={[range]} onChange={(k) => k[0] && set({range: k[0] as Range})} />
      <Grid minItem={320}>
        <Card variant="outlined" style={{padding: 16, gap: 8, alignItems: 'center'}}>
          <SectionTitle>Spending by category</SectionTitle>
          <DonutChart title="Spending by category" slices={slices} centerLabel="Spent" centerValue={f.money(total).replace('.00', '')} />
        </Card>
        <Card variant="outlined" style={{padding: 16, gap: 8}}>
          <SectionTitle>{range === 'week' ? 'Daily spending' : 'Spending by block'}</SectionTitle>
          <BarChart title={range === 'week' ? 'Daily spending, last 7 days' : 'Spending by 4-day block'} height={180} labels={bars.map((w) => w.label)} series={[{label: 'Spent', data: bars.map((w) => w.value)}]} unit="$" />
        </Card>
      </Grid>
    </ScreenScroll>
  );
}
